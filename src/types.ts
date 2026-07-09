export interface ClientIcon {
  id: string;
  name: string;
  relativePath: string;
  ext: string;
  size: number;
}

export interface Mapping {
  iconId: string;
  originalName: string;
  drawableName: string;
  packageName: string;
  activity: string;
  appName: string;
}

export interface PopularApp {
  name: string;
  packageName: string;
  activity: string;
  iconName: string;
  category: string;
}

export const POPULAR_APPS: PopularApp[] = [
  { name: "Chrome", packageName: "com.android.chrome", activity: "com.google.android.apps.chrome.Main", iconName: "chrome", category: "Google" },
  { name: "YouTube", packageName: "com.google.android.youtube", activity: "com.google.android.youtube.MainActivity", iconName: "youtube", category: "Google" },
  { name: "Gmail", packageName: "com.google.android.gm", activity: "com.google.android.gm.ConversationListActivityGmail", iconName: "gmail", category: "Google" },
  { name: "Maps", packageName: "com.google.android.apps.maps", activity: "com.google.android.maps.MapsActivity", iconName: "maps", category: "Google" },
  { name: "Play Store", packageName: "com.android.vending", activity: "com.android.vending.AssetBrowserActivity", iconName: "playstore", category: "Google" },
  { name: "Photos", packageName: "com.google.android.apps.photos", activity: "com.google.android.apps.photos.home.HomeActivity", iconName: "photos", category: "Google" },
  { name: "WhatsApp", packageName: "com.whatsapp", activity: "com.whatsapp.Main", iconName: "whatsapp", category: "Social" },
  { name: "Facebook", packageName: "com.facebook.katana", activity: "com.facebook.katana.LoginActivity", iconName: "facebook", category: "Social" },
  { name: "Instagram", packageName: "com.instagram.android", activity: "com.instagram.android.activity.MainTabActivity", iconName: "instagram", category: "Social" },
  { name: "Twitter / X", packageName: "com.twitter.android", activity: "com.twitter.android.StartActivity", iconName: "twitter", category: "Social" },
  { name: "Spotify", packageName: "com.spotify.music", activity: "com.spotify.music.MainActivity", iconName: "spotify", category: "Media" },
  { name: "Netflix", packageName: "com.netflix.mediaclient", activity: "com.netflix.mediaclient.ui.launch.LaunchActivity", iconName: "netflix", category: "Media" },
  { name: "Discord", packageName: "com.discord", activity: "com.discord.app.AppActivity", iconName: "discord", category: "Social" },
  { name: "Telegram", packageName: "org.telegram.messenger", activity: "org.telegram.ui.LaunchActivity", iconName: "telegram", category: "Social" },
  { name: "Settings", packageName: "com.android.settings", activity: "com.android.settings.Settings", iconName: "settings", category: "System" },
  { name: "Phone", packageName: "com.android.dialer", activity: "com.android.dialer.main.impl.MainActivity", iconName: "phone", category: "System" },
  { name: "Messages", packageName: "com.google.android.apps.messaging", activity: "com.google.android.apps.messaging.ui.ConversationListActivity", iconName: "messages", category: "System" },
  { name: "Camera", packageName: "com.android.camera", activity: "com.android.camera.Camera", iconName: "camera", category: "System" },
  { name: "Firefox", packageName: "org.mozilla.firefox", activity: "org.mozilla.firefox.App", iconName: "firefox", category: "Browsers" },
  { name: "Dolphin Browser", packageName: "mobi.mgeek.TunnyBrowser", activity: "mobi.mgeek.TunnyBrowser.BrowserActivity", iconName: "dolphin", category: "Browsers" },
  { name: "File Manager", packageName: "com.google.android.apps.nbu.files", activity: "com.google.android.apps.nbu.files.home.FilesMainActivity", iconName: "files", category: "System" },
  { name: "Slack", packageName: "com.Slack", activity: "com.slack.MainActivity", iconName: "slack", category: "Office" },
  { name: "Pinterest", packageName: "com.pinterest", activity: "com.pinterest.activity.PinActivity", iconName: "pinterest", category: "Social" },
  { name: "TikTok", packageName: "com.zhiliaoapp.musically", activity: "com.ss.android.ugc.aweme.main.MainActivity", iconName: "tiktok", category: "Social" },
];
