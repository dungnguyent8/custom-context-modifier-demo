# System Prompts

## Cấu trúc

- `system.md` - System prompt chính được AI sử dụng
- Có thể thay đổi nội dung file này để điều chỉnh cách AI phản hồi

## Cách hoạt động

1. **File-based**: AI sẽ đọc system prompt từ file `system.md`
2. **Caching**: Prompt được cache trong 5 phút để tránh đọc file liên tục
3. **Environment Override**: Có thể override bằng environment variable `SYSTEM_PROMPT_OVERRIDE`
4. **Fallback**: Nếu file không tồn tại hoặc có lỗi, sẽ sử dụng hardcoded prompt

## Các cách thay đổi system prompt

### Cách 1: Chỉnh sửa trực tiếp file (Khuyến nghị)
```bash
# Edit system.md trực tiếp
vim prompts/system.md
# hoặc
notepad prompts/system.md
```

### Cách 2: Environment Variable
```bash
# Tạo hoặc sửa file .env
echo "SYSTEM_PROMPT_OVERRIDE='Bạn là một trợ lý AI chuyên gia về...'" >> .env
```

### Cách 3: Runtime override
```bash
# Chạy với environment variable tạm thời
SYSTEM_PROMPT_OVERRIDE="Custom prompt here" npm run dev
```

## Nội dung system prompt

System prompt nên bao gồm:
- Vai trò của AI
- Cách định dạng phản hồi (markdown, headers, lists)
- Các nguyên tắc trả lời
- Các hạn chế cần tuân thủ

## Best Practices

1. **Clear and concise**: Giữ prompt ngắn gọn nhưng rõ ràng
2. **Markdown formatting**: Yêu cầu AI sử dụng markdown để dễ đọc
3. **Role definition**: Định nghĩa rõ vai trò của AI
4. **Guidelines**: Cung cấp hướng dẫn cụ thể về cách trả lời
5. **Language**: Sử dụng ngôn ngữ phù hợp với người dùng cuối

## Testing

Sau khi thay đổi system prompt:
1. Restart server để clear cache
2. Test với các câu hỏi khác nhau
3. Kiểm tra format và chất lượng response
4. Verify AI tuân thủ các guidelines trong prompt

## Caching

- System prompt được cache trong 5 phút
- Để force reload: restart server hoặc đợi 5 phút
- Log sẽ hiển thị nguồn của system prompt đang được sử dụng