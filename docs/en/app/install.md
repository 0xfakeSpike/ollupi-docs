# Install Ollupi and choose a model

Bring an Apple silicon Mac running macOS 12 or later, a model provider API key and an empty folder. This exercise uses fictional meeting notes and needs no Git or Go.

## Start on this Mac

1. Download the arm64 DMG from [Desktop releases](https://github.com/0xfakeSpike/ollupi-desktop/releases/latest). Drag Ollupi to Applications and launch it there. If macOS blocks the unnotarized app, verify the source before choosing **Open Anyway** in **System Settings → Privacy & Security**.
2. Choose **Start on this Mac**. Desktop starts the local Sandbox and Ollupi services. Already have a server? [Connect to it instead](/operate/server).
3. Open **Models → Add provider**. Select the service that issued your key, enter the key, choose a model, check its context and output limits and save. If discovery fails, enter the provider’s model ID manually. Star a default for this profile.

The connected server stores the key and shares the model catalog across profiles. Calls may incur charges. Use sample data and keep keys out of chat.

## Ready to try it?

Check that a default model is selected. [Download two sample files and review a delivery promise](/app/review). Your first project gives the conversation access to its files.

If the model is missing, check the active profile and server, then [troubleshoot](/app/troubleshooting).

## Updates

Launch from Applications and check **Settings → General**. The sidebar offers stable downloads and a restart to install. See [all releases](https://github.com/0xfakeSpike/ollupi-desktop/releases) for previews. Review [data and backups](/app/config) before upgrading.
