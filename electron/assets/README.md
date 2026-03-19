# Electron Icons

Place your app icons here before building:

| File         | Size     | Used for                    |
|--------------|----------|-----------------------------|
| icon.ico     | 256x256  | Windows installer + taskbar |
| icon.icns    | 512x512  | macOS .dmg + dock           |
| icon.png     | 512x512  | Linux AppImage + title bar  |

## Creating Icons from a PNG

If you have a 512x512 PNG, you can convert it:

**Windows .ico** (use online tool: https://icoconvert.com)

**macOS .icns**:
```bash
mkdir icon.iconset
sips -z 512 512 icon.png --out icon.iconset/icon_512x512.png
iconutil -c icns icon.iconset
```

**Linux .png**: use the 512x512 PNG directly.

A placeholder orange BBL icon is sufficient for development builds.
