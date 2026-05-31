import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { getWeatherLogic } from "./weatherService.js";

const server = new Server({ name: "test-server", version: "1.0.0" }, { capabilities: { tools: {} } });

// Khai báo tool
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [{
            name: "get_weather",
            description: "Lấy thời tiết của một thành phố",
            inputSchema: {
                type: "object",
                properties: { city: { type: "string" } },
                required: ["city"]
            }
        }]
    };
});

// Xử lý khi tool được gọi
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (request.params.name === "get_weather") {
        const city = request.params.arguments?.city as string;
        // Gọi logic từ service
        const weatherString = await getWeatherLogic(city); 
        return {
            content: [{ type: "text", text: weatherString }]
        };
    }
    throw new Error("Tool không tồn tại");
});

// Chạy server qua luồng Stdio
const transport = new StdioServerTransport();
server.connect(transport).catch(console.error);