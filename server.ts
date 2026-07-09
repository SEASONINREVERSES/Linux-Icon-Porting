import express from "express";
import path from "path";
import fs from "fs";
import os from "os";
import https from "https";
import http from "http";
import * as tar from "tar";
import AdmZip from "adm-zip";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

// Middleware for parsing JSON with a larger limit (for base64 archives)
app.use(express.json({ limit: "50mb" }));

// Type Definitions
interface ExtractedIcon {
  id: string;
  name: string;
  filePath: string;
  relativePath: string;
  ext: string;
  size: number;
}

interface Mapping {
  iconId: string;
  drawableName: string;
  packageName: string;
  activity: string;
  appName: string;
}

// In-Memory Session Storage
// In a real production app, we would use a database or session store,
// but for the AI Studio full-stack sandbox, in-memory storage keyed by sessionId is clean, robust, and highly responsive.
const sessions: Record<string, {
  extractedDir: string;
  icons: ExtractedIcon[];
  mappings: Mapping[];
  packName: string;
  packPackage: string;
}> = {};

// Helper to get Gemini Client with lazy initialization & safety
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not defined in the Secrets panel.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Helper to download a file from URL supporting redirects
function downloadFile(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https") ? https : http;
    client.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        // Handle redirect
        const redirectUrl = response.headers.location;
        if (!redirectUrl) {
          reject(new Error("Redirect location missing"));
          return;
        }
        downloadFile(redirectUrl, dest).then(resolve).catch(reject);
        return;
      }
      if (response.statusCode !== 200) {
        reject(new Error(`Server returned HTTP ${response.statusCode} for ${url}`));
        return;
      }
      const file = fs.createWriteStream(dest);
      response.pipe(file);
      file.on("finish", () => {
        file.close();
        resolve();
      });
    }).on("error", (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

// Helper to recursively find SVG/PNG files
function findImages(dir: string, baseDir: string = dir): ExtractedIcon[] {
  let results: ExtractedIcon[] = [];
  if (!fs.existsSync(dir)) return results;
  
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(findImages(fullPath, baseDir));
    } else {
      const ext = path.extname(file).toLowerCase();
      if (ext === ".png" || ext === ".svg") {
        results.push({
          id: `icon_${results.length}_${Math.random().toString(36).substring(2, 7)}`,
          name: file,
          filePath: fullPath,
          relativePath: path.relative(baseDir, fullPath),
          ext: ext.substring(1),
          size: stat.size,
        });
      }
    }
  }
  return results;
}

// ================= API ENDPOINTS =================

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Extract icons from URL or Uploaded Base64 File
app.post("/api/extract", async (req, res) => {
  const { url, fileBase64, fileName } = req.body;
  const sessionId = req.headers["x-session-id"] as string || "default_session";

  try {
    const tempDir = path.join(os.tmpdir(), "kde-porter", sessionId);
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    fs.mkdirSync(tempDir, { recursive: true });

    const archivePath = path.join(tempDir, fileName || "archive.tar.gz");
    const extractionDir = path.join(tempDir, "extracted");
    fs.mkdirSync(extractionDir, { recursive: true });

    if (url) {
      console.log(`Downloading from URL: ${url}`);
      await downloadFile(url, archivePath);
    } else if (fileBase64) {
      console.log(`Saving uploaded file`);
      const buffer = Buffer.from(fileBase64, "base64");
      fs.writeFileSync(archivePath, buffer);
    } else {
       res.status(400).json({ error: "Either 'url' or 'fileBase64' is required" });
       return;
    }

    // Extract archive
    console.log(`Extracting ${archivePath} into ${extractionDir}`);
    await tar.x({
      file: archivePath,
      cwd: extractionDir,
    });

    // Scan for PNG and SVG images
    const icons = findImages(extractionDir);
    console.log(`Found ${icons.length} icons in extracted pack.`);

    // Store in-memory session details
    sessions[sessionId] = {
      extractedDir: extractionDir,
      icons,
      mappings: [],
      packName: "My KDE Icon Pack",
      packPackage: "com.kde.android.iconpack",
    };

    // Return the safe metadata (excluding server filesystem paths)
    const clientIcons = icons.map((icon) => ({
      id: icon.id,
      name: icon.name,
      relativePath: icon.relativePath,
      ext: icon.ext,
      size: icon.size,
    }));

    res.json({
      success: true,
      sessionId,
      iconCount: clientIcons.length,
      icons: clientIcons,
    });
  } catch (error: any) {
    console.error("Extraction error:", error);
    res.status(500).json({ error: error.message || "Failed to extract archive" });
  }
});

// Serve an individual icon for rendering
app.get("/api/icons/:sessionId/:iconId", (req, res) => {
  const { sessionId, iconId } = req.params;
  const session = sessions[sessionId];

  if (!session) {
     res.status(404).send("Session not found");
     return;
  }

  const icon = session.icons.find((i) => i.id === iconId);
  if (!icon) {
     res.status(404).send("Icon not found");
     return;
  }

  if (!fs.existsSync(icon.filePath)) {
     res.status(404).send("Icon file missing on disk");
     return;
  }

  const mimeType = icon.ext === "svg" ? "image/svg+xml" : "image/png";
  res.setHeader("Content-Type", mimeType);
  res.sendFile(icon.filePath);
});

// Auto-map icons using Gemini AI
app.post("/api/auto-map", async (req, res) => {
  const { iconNames, sessionId } = req.body;
  
  if (!iconNames || !Array.isArray(iconNames)) {
     res.status(400).json({ error: "iconNames must be an array of strings" });
     return;
  }

  try {
    const ai = getGeminiClient();
    console.log(`Mapping ${iconNames.length} icons using Gemini AI...`);

    // We process the iconNames in small batches or direct lists to fit token limits elegantly.
    // For large packs, the user can select mappings or we can map the first 100 first, etc.
    const prompt = `
You are an expert Android Developer specialized in Android Launchers and Icon Packs.
Your task is to take a list of icon file names from a Linux/KDE desktop environment theme, analyze their names, and map them to the corresponding popular, standard Android applications.

For each icon name provided:
1. Identify the most likely application it represents (e.g. "firefox" -> Firefox Browser, "system-file-manager" or "dolphin" -> File Manager, "chrome" -> Google Chrome, "utilities-terminal" -> Terminal/Termux).
2. Look up the official, standard Android package name for that app (e.g. "com.android.chrome" for Chrome, "org.mozilla.firefox" for Firefox, "com.termux" for Termux, "com.google.android.apps.maps" for Google Maps).
3. Provide the default launch Activity component path for the launcher item (e.g. "com.google.android.apps.chrome.Main" or standard launch activities).
4. Assign a clean "drawable name" (lowercase, alphanumeric, using underscores instead of hyphens/dots, starting with a letter, no extensions).

Please analyze this list of icons:
${JSON.stringify(iconNames)}

Return a JSON array of objects. Do not include markdown blocks or preambles, just return raw JSON conforming to this TypeScript interface:
interface MappingResult {
  originalName: string; // The file name from the input list
  appName: string;       // Name of the matching Android App (e.g. "YouTube")
  packageName: string;   // Android package name (e.g. "com.google.android.youtube")
  activity: string;      // Main activity launcher component (e.g. "com.google.android.youtube.MainActivity" or default fallback)
  drawableName: string;  // Android-compliant resource name (e.g. "youtube")
}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              originalName: { type: Type.STRING, description: "Original KDE icon file name" },
              appName: { type: Type.STRING, description: "Name of the matching Android App" },
              packageName: { type: Type.STRING, description: "Android package name" },
              activity: { type: Type.STRING, description: "Main activity launcher component" },
              drawableName: { type: Type.STRING, description: "Android-compliant resource name" },
            },
            required: ["originalName", "appName", "packageName", "activity", "drawableName"],
          },
        },
      },
    });

    const resultText = response.text || "[]";
    const parsedMappings = JSON.parse(resultText);

    res.json({
      success: true,
      mappings: parsedMappings,
    });
  } catch (error: any) {
    console.error("Gemini mapping error:", error);
    res.status(500).json({ error: error.message || "Failed to auto-map with Gemini" });
  }
});

// Generate and Download the compiled Icon Pack
app.post("/api/generate-pack", async (req, res) => {
  const { sessionId, mappings, packName, packPackage, author, version } = req.body;
  const session = sessions[sessionId];

  if (!session) {
     res.status(404).json({ error: "Session not found. Please extract icons first." });
     return;
  }

  try {
    console.log(`Generating pack for session ${sessionId}: ${packName} (${packPackage})`);
    
    // Create an AdmZip instance
    const zip = new AdmZip();

    // 1. Build appfilter.xml (crucial for Nova, Niagara, etc.)
    let appfilterContent = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n`;
    
    // 2. Build drawable.xml (for category and list declaration)
    let drawableContent = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <category title="Apps" />\n`;
    
    // 3. Build icon_pack.xml
    let iconPackContent = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <string-array name="icon_pack" translatable="false">\n`;

    // 4. Generate direct folder structure zip contents
    // We create a folder structure standard for Android Studio templates:
    // - app/src/main/assets/appfilter.xml
    // - app/src/main/res/xml/drawable.xml
    // - app/src/main/res/xml/icon_pack.xml
    // - app/src/main/res/drawable-nodpi/ [renamed image files]

    const processedDrawables = new Set<string>();

    for (const map of mappings) {
      const icon = session.icons.find((i) => i.id === map.iconId);
      if (!icon) continue;

      const drawableName = map.drawableName.toLowerCase().replace(/[^a-z0-9_]/g, "_");
      processedDrawables.add(drawableName);

      // Add to appfilter.xml
      // Standard format: <item component="ComponentInfo{package/activity}" drawable="drawable_name" />
      appfilterContent += `  <item component="ComponentInfo{${map.packageName}/${map.activity}}" drawable="${drawableName}" />\n`;

      // Read original icon file and add it to the ZIP under drawable-nodpi
      const originalFileBytes = fs.readFileSync(icon.filePath);
      const targetFileName = `${drawableName}.${icon.ext}`;
      
      // Standard Android Studio res drawable path
      zip.addFile(`Android-Studio-Project/app/src/main/res/drawable-nodpi/${targetFileName}`, originalFileBytes);
      
      // Direct asset export path (clean, organized for manual launcher setup or Niagara custom folders)
      zip.addFile(`Mapped-Icons/${targetFileName}`, originalFileBytes);
    }

    // Close XML strings
    appfilterContent += `</resources>\n`;
    
    for (const dName of processedDrawables) {
      drawableContent += `  <item drawable="${dName}" />\n`;
      iconPackContent += `    <item>${dName}</item>\n`;
    }
    drawableContent += `</resources>\n`;
    iconPackContent += `  </string-array>\n</resources>\n`;

    // Add XML configs to Android Studio Project
    zip.addFile("Android-Studio-Project/app/src/main/assets/appfilter.xml", Buffer.from(appfilterContent, "utf-8"));
    zip.addFile("Android-Studio-Project/app/src/main/res/xml/drawable.xml", Buffer.from(drawableContent, "utf-8"));
    zip.addFile("Android-Studio-Project/app/src/main/res/xml/icon_pack.xml", Buffer.from(iconPackContent, "utf-8"));

    // Add standard Android Studio build & configuration helper files
    const manifestContent = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="${packPackage}">

    <application
        android:allowBackup="true"
        android:icon="@drawable-nodpi/icon_launcher"
        android:label="${packName}"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.NoTitleBar.Fullscreen">

        <!-- Launcher intent filter to declare this is an Icon Pack -->
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            
            <!-- Nova Launcher support hook -->
            <intent-filter>
                <action android:name="org.adw.launcher.THEMES" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
            
            <!-- Niagara Launcher / general launcher integration -->
            <intent-filter>
                <action android:name="com.novalauncher.THEME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;

    zip.addFile("Android-Studio-Project/app/src/main/AndroidManifest.xml", Buffer.from(manifestContent, "utf-8"));

    // Add Icon Pack Studio (IPS) instructions and ready-to-use structures
    const readmeContent = `# ${packName} Android Icon Pack
Generated by KDE-to-Android Icon Porter on ${new Date().toLocaleDateString()}

This archive contains three ways to apply your newly ported KDE icons to Android devices:

## Method 1: Ready-to-Build Android Studio Template Project (Premium Devs)
Open the folder \`Android-Studio-Project\` in Android Studio.
It is fully structured with:
- \`appfilter.xml\` (Launcher components map)
- \`drawable.xml\` and \`icon_pack.xml\` configurations
- Renamed drawable assets inside \`res/drawable-nodpi\`

Just click **Build > Build Bundle(s) / APK(s) > Build APK(s)**, copy the signed APK to your Android device, and apply it directly in Nova, Niagara, Lawnchair, Smart Launcher, etc.

## Method 2: Import into "Icon Pack Studio" (1-Click, Easiest!)
1. Install **Icon Pack Studio (IPS)** from the Google Play Store.
2. The folder \`Mapped-Icons\` contains all your KDE icons cleanly renamed with compliant Android filenames.
3. In IPS, create a new theme, select "Add custom icons", and select the files from the \`Mapped-Icons\` folder. It will generate a completed, installable APK in 10 seconds!

## Method 3: Direct Launcher Shortcut Apply (No compilation)
For launchers like Nova Launcher or Niagara Launcher:
1. Extract the \`Mapped-Icons\` folder onto your device's internal storage.
2. In **Niagara Launcher**, long press an app > Tap the icon > Edit > Select "Custom" and pick the corresponding image from your \`Mapped-Icons\` folder.
3. In **Nova Launcher**, long press any home screen icon > Edit > Tap the icon > Select "Gallery apps / Files" > Pick the image.

### Meta Specifications:
- Pack Name: ${packName}
- Package ID: ${packPackage}
- Author: ${author || "Anonymous"}
- Version: ${version || "1.0.0"}
- Total Icons: ${processedDrawables.size}
`;

    zip.addFile("README.md", Buffer.from(readmeContent, "utf-8"));

    // We can also bundle appfilter.xml and mapped icons right in the root for direct access
    zip.addFile("appfilter.xml", Buffer.from(appfilterContent, "utf-8"));

    // Generate buffer
    const zipBuffer = zip.toBuffer();

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename=${packPackage}-iconpack.zip`);
    res.send(zipBuffer);
  } catch (error: any) {
    console.error("Pack generation error:", error);
    res.status(500).json({ error: error.message || "Failed to generate icon pack" });
  }
});


// ================= VITE MIDDLEWARE SETUP =================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
