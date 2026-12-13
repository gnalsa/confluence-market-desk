# Boiler Room Market for Apple silicon
A standalone local research desk, CLI and stdio MCP bridge. Requires Node.js 22 or 24. No npm dependencies. Install the native Apple silicon packages from https://nodejs.org/ and https://ollama.com/download/mac if needed.

Extract the ZIP and open Terminal in local-client. Start Ollama, then run:

    ollama pull qwen3:4b
    node app.mjs

The Mac opens http://127.0.0.1:4317. Select a locally installed model, use Auto for up to three tool calls or select a tool and edit its JSON arguments. Stop with Ctrl+C. Data only mode works without Ollama. No wallets are available to the model. Use a local model and disable Ollama cloud features if you require strictly local inference. Network requests to Boiler Room Market contain only validated tool names and parameters. No question text or conversation history is included. No telemetry or remote login is needed by this client.

    node app.mjs markets '{"group":"Crypto"}'
    node app.mjs idea '{"symbol":"NVDA"}'
    node app.mjs subnet '{"netuid":64,"interval":"1W"}'
    node app.mjs brief
    node --test test.mjs

The brief command inspects a testnet x402 challenge. There is no signer. For other local MCP hosts use the absolute paths printed by which node and pwd.

    {"mcpServers":{"boiler-room":{"command":"/absolute/path/to/node","args":["/absolute/path/to/local-client/app.mjs","--mcp"]}}}

## Optional owner recovery
Keep the private encrypted V3 JSON away from this project. Never upload it to the site. Run node recover.mjs in a private Terminal. Copy only its temporary public pairing key. Sign in to the site admin as owner. Open Base Sepolia recovery, paste your own pairing key, wrap, and paste the sealed response back into that same Terminal. Type SHOW only on a private screen. Save the password in Apple Passwords or another password manager separately from the JSON. Terminal scrollback and screen recording may retain it. Use the JSON and password with a trusted Ethereum V3 keystore importer if you need local wallet custody. This client does not import keys. Back up both parts before changing hosting secrets. Do not use this test key on mainnet.
