# Event tools

The event workspace includes six tools and the Ask Nexo browser assistant. Select tools in Studio, run them against one brief, then export a ZIP or publish a site. The Agentic Web runtime loads the site manifest and connects the assistant to the selected actions.

## Event data and privacy

Room Scout uses the three [IISc Bengaluru seminar halls](https://www.iisc.ac.in/locations/jn-tata-auditorium/). Print Quotes uses single-sided monochrome A4 rates from [Printster](https://printster.in/print/facts) and [PrintPDFOnline](https://printpdfonline.com/pricing). Published rate snapshots and their verification date live in `public/logic.js`. Check the original pages before updating prices, the date and the assertions in `qa/logic.test.mjs`. Additional taxes and delivery are excluded. Slot Finder compares three entered windows in IST. No tool reserves a hall, verifies admission, places an order or checks an external calendar.

Publishing makes the event brief public, including the title, date, guest count and budget. The server removes the availability windows. Downloaded Studio ZIP files contain the full brief including any windows. Cloud chat sends prompts and tool results to Workers AI. The two Workers share a cap of 48 model requests per UTC day. One chat turn may use several requests.

Cloudflare D1 stores project and version records. A browser cookie controls release management for up to one year. Clearing that cookie loses management access. Use Deployments → Versions → Unpublish to remove a site. Up to 12 sites per workspace and 24 versions per site are supported. Restoring a version restores its configuration, while all public releases share the current runtime.
