// tests/e2e.test.ts
import { expect, test, describe, beforeAll, afterAll } from 'vitest';
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import Anthropic from "@anthropic-ai/sdk";
import 'dotenv/config'; // Nạp biến môi trường từ file .env

describe('E2E Test: Real Claude Client với MCP Server', () => {
    let mcpClient: Client;
    let transport: StdioClientTransport;

    beforeAll(async () => {
        // 1. Khởi động file server.ts dưới dạng một tiến trình con (Child Process)
        // Trong Windows cần thêm shell: true
        transport = new StdioClientTransport({
            command: "npx",
            args: ["tsx", "src/server.ts"],
            // @ts-ignore - shell option không có trong type definition nhưng cần thiết cho Windows
            shell: true
        });

        // 2. Kết nối MCP Client tới Server đó
        mcpClient = new Client({ name: "vitest-client", version: "1.0.0" }, { capabilities: {} });
        await mcpClient.connect(transport);
    });

    afterAll(async () => {
        // Dọn dẹp: Đóng kết nối sau khi test xong
        await transport.close();
    });

    test('Claude tự động phân tích và gọi đúng tool get_weather', async () => {
        // 3. Xin danh sách công cụ từ MCP Server
        const toolsResponse = await mcpClient.listTools();
        
        // 4. Định dạng lại chuẩn Tool của MCP sang chuẩn Tool của Anthropic SDK
        const claudeTools = toolsResponse.tools.map(t => ({
            name: t.name,
            description: t.description,
            input_schema: t.inputSchema
        }));

        // 5. Khởi tạo kết nối API tới não bộ Claude
        const anthropic = new Anthropic({
            apiKey: process.env.ANTHROPIC_API_KEY
        });

        // 6. Gửi câu hỏi mồi cho Claude
        const message = await anthropic.messages.create({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 500,
            tools: claudeTools as any,
            messages: [{ role: "user", content: "Bạn xem giúp tôi thời tiết ở Hà Nội hôm nay thế nào?" }]
        });

        // 7. BƯỚC KIỂM THỬ QUAN TRỌNG NHẤT (Assertions)
        // Tìm xem trong câu trả lời của Claude có chứa tín hiệu xin gọi Tool không
        const toolUseBlock = message.content.find(block => block.type === 'tool_use');
        
        // Đảm bảo rằng Claude quyết định dùng Tool
        expect(toolUseBlock).toBeDefined();
        
        // Đảm bảo rằng Claude chọn đúng tool tên là 'get_weather'
        expect(toolUseBlock?.name).toBe('get_weather');

        // Đảm bảo rằng Claude bóc tách được chữ "Hà Nội" từ câu hỏi tự nhiên
        if (toolUseBlock && 'input' in toolUseBlock) {
            const inputParams = toolUseBlock.input as { city: string };
            expect(inputParams.city.toLowerCase()).toContain('hà nội');
        }
    }, 20000); // Tăng timeout lên 20 giây vì gọi API qua mạng internet sẽ mất thời gian
});