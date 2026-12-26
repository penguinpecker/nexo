# Third-party notices

Nexo's own code is licensed under the [Apache License 2.0](LICENSE). The following components retain their respective licenses.

| Component | License and attribution |
| --- | --- |
| [Agentic Web browser runtime](https://github.com/cognizant-ai-labs/agentic-web/tree/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website/runtime) | [Apache 2.0](public/runtime/LICENSE.txt). The [upstream notes](public/runtime/README.md) document the underlying nsdeploy revision and changes. |
| Geist | [SIL Open Font License 1.1](public/geist-license.txt), The Geist Project Authors |
| Anton | [SIL Open Font License 1.1](public/anton-license.txt), The Anton Project Authors |
| React, React DOM, Scheduler, Phosphor Icons and fflate | [Package licenses and copyright notices](public/third-party-licenses.txt) |
| QuickJS, quickjs-emscripten and its WebAssembly bindings | [Package licenses and copyright notices](public/third-party-licenses.txt) |
| Model Context Protocol SDK and bundled dependencies | [Package licenses and copyright notices](public/third-party-licenses.txt) |

Run `npm run notices` after changing bundled dependencies to refresh the package notices from the installed versions. The locked dependency tree is in [package-lock.json](package-lock.json).
