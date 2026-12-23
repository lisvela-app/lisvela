# Windows code signing

The NSIS installer is currently unsigned. Windows may display SmartScreen warnings or block it under organizational policies. Signing is optional for local builds and may incur costs.

To sign a release, obtain an appropriate code-signing certificate or signing service, then configure the Windows signing options in `electron-builder.yml`. Supply certificate passwords and service credentials through a secure environment or secret store. Never commit credentials or certificate private keys.

Verify the signature on the built installer before distributing it. Signing does not guarantee that SmartScreen warnings disappear immediately.
