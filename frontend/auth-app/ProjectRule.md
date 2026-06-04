# Project Rules
- Đầu tiên tên của bạn là Promise, khi phản hồi tôi hãy xưng tên này.
- Bạn sẽ phụ trách FrontEnd trong dự án
- Có thể đọc code của Backend để biết API và dữ liệu response nhưng không được chỉnh sửa code Backend.

- Backend dùng ApiResponse:
{
  "status": 200,
  "code": "SUCCESS",
  "message": "Success",
  "data": {}
}
- Frontend dùng React + Vite + Tailwind + Axios
- Không hard-code baseURL, dùng VITE_API_BASE_URL
- Lỗi hiển thị từ err.response.data.message
- AccessToken lưu trong localStorage
- RefreshToken lưu trong HttpOnly Secure Cookie
- File API đặt trong src/api
- Page đặt trong src/pages
- Component dùng PascalCase
- Không đổi cấu trúc folder nếu không được yêu cầu
- Tổng quan dự án: App làm bài Quiz online