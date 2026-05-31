import { spawn } from 'child_process';
import { expect, test, describe, beforeAll, afterAll } from 'vitest';

describe('Integration Test: MCP Protocol', () => {
    let mcpProcess: any;

    beforeAll(() => {
        // Bật ngầm server - trong Windows cần dùng shell: true
        mcpProcess = spawn('npx', ['tsx', 'src/server.ts'], {
            shell: true,
            stdio: ['pipe', 'pipe', 'pipe']
        });
    });

    afterAll(() => {
        // Tắt server sau khi test xong
        mcpProcess.kill();
    });

    test('Server trả về đúng chuẩn JSON-RPC khi hỏi danh sách Tool', () => {
        return new Promise((resolve, reject) => {
            let isResolved = false;

            mcpProcess.stdout.on('data', (data: Buffer) => {
                const output = data.toString();

                // Dùng try...catch để bỏ qua các dòng log rác không phải JSON
                try {
                    const response = JSON.parse(output);

                    // Chỉ kiểm tra và resolve khi bắt đúng gói tin phản hồi của chúng ta
                    if (response.id === 'test-id-1' && !isResolved) {
                        isResolved = true;
                        expect(response.jsonrpc).toBe('2.0');
                        expect(response.result.tools[0].name).toBe('get_weather');
                        resolve(true); // Thành công, kết thúc test
                    }
                } catch (err) {
                    // Bỏ qua các dòng không phải JSON
                }
            });

            mcpProcess.stderr.on('data', (data: Buffer) => {
                console.error(`Lỗi từ Server: ${data.toString()}`);
            });

            // Đợi server khởi động rồi gửi request
            setTimeout(() => {
                const request = {
                    jsonrpc: "2.0",
                    id: "test-id-1",
                    method: "tools/list"
                };
                mcpProcess.stdin.write(JSON.stringify(request) + '\n');
            }, 2000); // Tăng lên 2 giây để server kịp khởi động

            // Timeout backup để tránh test chạy mãi
            setTimeout(() => {
                if (!isResolved) {
                    reject(new Error('Timeout: Không nhận được phản hồi từ server sau 10 giây'));
                }
            }, 10000);

        });
    }, 15000);
});