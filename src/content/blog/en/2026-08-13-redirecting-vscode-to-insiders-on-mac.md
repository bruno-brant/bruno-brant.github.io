---
title: "Redirecting vscode:// on macOS"
date: 2026-07-20 00:00:00
categories: [Customization]
tags: [software, tools, macOS]
excerpt_separator: <!--more-->
---
I've been using the [Insiders version of vscode](https://code.visualstudio.com/insiders) for many, many years - while it does break sometimes, I like most of the new features that get there much earlier than on stable, and I gotta say that by now I love the green icon instead of the more serious blue one.

At Uber, with macOS, we have plenty of tools that open vscode directly by using it's URL (`vscode://`). Unfortunately, Microsoft designed Insiders to behave as a separate application, so everything - the folders it uses, the protocol, the CLI shortcut, everything is different: it's not a drop-in replacement to vscode stable. In case of the URL, it's `vscode-insiders://`; for the CLI, it's `code-insiders`.

Recently, I've been using a tool that allows me to inspect multiple worktrees that agents are working on, and that tool opens vscode by using the URL (it's actually an SSH url, which makes it a bit worse to have to navigate manually). It got me to the point where I needed a permanent solution to this issue (before, I was working with scripts that for CLI would add the insiders suffix to the URL protocol). So I decided to simply re-register the protocol, something that is somewhat simple to do in Windows - [a register change](https://stackoverflow.com/questions/80650/how-do-i-register-a-custom-url-protocol-in-windows).

Alas, that's a bit more tricky in Apple-land. See, the protocol is part of the app manifest, and changing it directly invalidates the app signature, which would cause a lot of problems. Also, this would mean problems when updating the app, and insiders update once or twice a day!

I'm writing this to document how I did it - sure, it was a simple Claude query, but still, I like to leave it for future reference:

<!--more-->

## Create A Shim App

Instead of changing vscode bundle, we will create a shim that will redirect to the correct insiders version.

To do that, we use AppleScript - completely new territory to me, but I imagine not far from vbscript:

```applescript
on open location this_URL
    do shell script "open " & quoted form of ("vscode-insiders://" & (text 10 thru -1 of this_URL))
end open location
```

_Fancy language. `quoted form of` is like I'm writing COBOL again... `text 10 thru -1 of`, heck, reads like English, huh?_

You can use the script editor. When saving, choose File Format: "Application", and put it in the applications folder. Claude suggested naming it `VSCode URL Router.app`, which I liked.

## 2 Register the scheme

This section is already very mac-ky for me. PlistBuddy helps us edit Plist files, which, accordingly to Google, stores application settings. You can see from the command below that we are creating a plist file called Info.plist inside the application folder / Contents. We set a identifier - likely, because it had none after saving the app via script editor; we identify it like `local.vscode-url-router`, a name you should customize if you called your app anything else. Then we set a property called `CFBundleURLTypes` as an array of dicts, and set the first item to be `vscode` which, I guess, is the scheme for the URL that we are registering:

```bash
  SHIM="/Applications/VSCode URL Router.app"
  /usr/libexec/PlistBuddy \
    -c 'Set :CFBundleIdentifier local.vscode-url-router' \
    -c 'Add :CFBundleURLTypes array' \
    -c 'Add :CFBundleURLTypes:0 dict' \
    -c 'Add :CFBundleURLTypes:0:CFBundleURLName string vscode' \
    -c 'Add :CFBundleURLTypes:0:CFBundleURLSchemes array' \
    -c 'Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string vscode' \
    "$SHIM/Contents/Info.plist"
```

Taking a peek at the plist file, I can see it's a plain XML:

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLName</key>
    <string>vscode</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>vscode</string>
    </array>
  </dict>
</array>
```

I don't know why we wouldn't edit this file manually after creation, but I will not betray Claude instructions here. If it says use PlistBuddy, that's what I'll do.

## 3 Code Sign The App

We've created a new app, so we need to sign it. 

```sh
codesign --force --sign - "$SHIM"

```

The snippet is very straightforward - just use `codesign` to sign it.

## 4 Register The App

This last step is a bit elusive - we've already set the app to open the protocol, sure, but the OS still doesn't know about it. We've just structured the app. We leverage the `lsregister` tool to register the app, which I'm assuming will read the plist file to understand what the app does.

```sh
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$SHIM"
```

## Conclusion

I'm looking forward to learn what else I can do with AppleScript and all other tools that come bundled in the OS. Meanwhile, this will save me writing a lot of scripts and fighting the internal tools we have here.
