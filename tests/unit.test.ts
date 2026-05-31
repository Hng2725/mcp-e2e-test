import { expect, test, describe } from 'vitest';
import { getWeatherLogic } from '../src/weatherService';

describe('Unit Test: Weather Logic', () => {
    test('Trả về đúng thời tiết Hà Nội', async () => {
        const result = await getWeatherLogic('Hà Nội');
        expect(result).toContain('25 độ C');
    });

    test('Bắt lỗi nếu không truyền thành phố', async () => {
        await expect(getWeatherLogic('')).rejects.toThrow("Tên thành phố không được để trống");
    });
});