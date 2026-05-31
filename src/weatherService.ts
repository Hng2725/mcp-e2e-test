export async function getWeatherLogic(city: string) {
    if (!city || city.trim() === "") {
        throw new Error("Tên thành phố không được để trống");
    }
    
    // Giả lập logic xử lý
    if (city.toLowerCase().includes("hà nội")) {
        return "Thời tiết tại Hà Nội đang là 25 độ C, nắng đẹp.";
    }
    return `Thời tiết tại ${city} đang là 20 độ C, nhiều mây.`;
}