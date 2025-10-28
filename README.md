# 🤖 AI Chat Assistant with Advanced Context Optimization

Một chatbot AI thông minh với hệ thống context optimization tiên tiến, hỗ trợ thinking process, personalized responses, và document intelligence.

## ✨ Features

### 🎯 Core Chat Features
- **Real-time streaming responses** với thinking và answering phases
- **Markdown formatting** cho readable responses
- **Vietnamese language support** với localized interface
- **Responsive design** works trên desktop và mobile
- **Collapsible thinking sections** cho clean UI

### 🧠 Advanced Context Optimization
- **Conversation Summarization** - Giảm token usage 40-60%
- **Dynamic System Prompts** với variable substitution
- **Intent Detection** và Entity Extraction
- **User Preference Learning** và Personalization
- **Document Upload & RAG** (Retrieval-Augmented Generation)
- **Context Filtering & Ranking** cho relevance optimization

*Xem đầy đủ tại [CONTEXT_FEATURES.md](./CONTEXT_FEATURES.md)*

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm hoặc yarn
- OpenAI-compatible API key

### Installation

1. **Clone repository**
```bash
git clone <repository-url>
cd "test openai compatible"
```

2. **Install dependencies**
```bash
npm install
```

3. **Setup environment variables**
```bash
cp .env.example .env
```

4. **Configure .env file**
```env
# OpenAI API Configuration
OPENAI_API_KEY=your_api_key_here
OPENAI_BASE_URL=https://api.z.ai/api/coding/paas/v4

# System Prompt Configuration (Optional)
# SYSTEM_PROMPT_OVERRIDE=Your custom system prompt
```

5. **Start development server**
```bash
npm run dev
```

6. **Open browser**
```
http://localhost:3000
```

## 📁 Project Structure

```
├── app/
│   ├── api/
│   │   ├── chat/
│   │   │   └── route.js              # Main chat API với context optimization
│   │   └── documents/
│   │       ├── upload/route.js       # Document upload API
│   │       └── search/route.js       # Document search API
│   └── layout.js                     # Root layout
├── components/
│   └── Chat.js                       # Main chat component
├── lib/
│   ├── contextOptimizer.js           # Context optimization algorithms
│   ├── userPreferences.js            # User learning system
│   └── documentProcessor.js          # Document processing & chunking
├── prompts/
│   ├── system.md                     # Dynamic system prompt template
│   └── README.md                     # System prompt documentation
├── styles/
│   └── Chat.module.css               # Chat styling với markdown support
├── data/                             # User data (auto-created)
│   ├── preferences/                  # User preferences storage
│   └── documents/                    # Uploaded documents storage
├── .env.example                      # Environment template
├── CONTEXT_FEATURES.md               # Detailed context optimization docs
└── README.md                         # This file
```

## 🎮 Usage

### Basic Chat
1. Mở browser đến `http://localhost:3000`
2. Nhập câu hỏi vào chat box
3. Nhấn Enter hoặc click "Gửi"
4. Xem AI thinking process và response

### Advanced Features

#### Custom System Prompt
Edit file `prompts/system.md` để customize AI behavior:
```markdown
Bạn là một trợ lý AI...
{{#if technical}}
- Focus on technical accuracy
{{/if}}
```

#### Document Upload
```bash
# Upload document qua API
curl -X POST http://localhost:3000/api/documents/upload \
  -F "file=@document.pdf" \
  -F "userId=user123"
```

#### Context Search
```bash
# Search trong documents
curl -X POST http://localhost:3000/api/documents/search \
  -H "Content-Type: application/json" \
  -d '{"query": "react hooks", "userId": "user123"}'
```

## 🛠️ Configuration

### System Prompt Variables
System prompt hỗ trợ các variables động:
- `{{date}}`, `{{time}}` - Thời gian hiện tại
- `{{user_level}}` - Beginner/Intermediate/Advanced
- `{{domain}}` - Technical/General
- `{{intent}}` - User intent type
- `{{technologies}}` - Technologies trong conversation

### User Preferences
Hệ thống tự động học từ user behavior:
- **Communication style**: Language, tone, detail level
- **Technical preferences**: Programming languages, frameworks
- **Learning patterns**: Examples vs theory preference
- **Satisfaction tracking**: Response quality scores

### Document Processing
- **Supported formats**: TXT, MD, PDF, DOCX, HTML
- **File size limit**: 10MB
- **Chunk size**: 1000 characters với 100 overlap
- **Auto-keyword extraction** cho relevance scoring

## 📊 Performance Optimization

### Token Optimization
- **Conversation summarization** giảm context length
- **Smart filtering** giữ chỉ relevant messages
- **Ranking algorithm** prioritize important content
- **Result**: 40-60% token reduction

### Response Quality
- **Intent-based templates** cho structured responses
- **Personalized system prompts** adapt to user level
- **Document RAG** provide accurate contextual information
- **User preference learning** improve over time

### Caching Strategy
- **System prompt cache**: 5 minutes với variable awareness
- **User preference cache**: Persistent file storage
- **Document chunk cache**: Efficient search indexing

## 🧠 AI Streaming với Thinking & Answering

- **🔮 Thinking Phase**: Hiển thị luồng suy nghĩ của AI với style tím và hiệu ứng shimmer
- **💬 Answering Phase**: Hiển thị câu trả lời cuối cùng với style xanh lá
- **✨ Real-time Streaming**: Text xuất hiện từng từ ngay khi AI "nghĩ"
- **🎨 Phân biệt rõ ràng**: Style khác nhau hoàn toàn giữa thinking và answering
- **📜 Context Preservation**: Luồng suy nghĩ được giữ lại làm context cho câu trả lời

### 🎭 Hiệu ứng Visual:
- **Thinking**: Nền tím gradient, font chữ monospace, cursor sparkle ✨
- **Answering**: Nền trắng viền xanh, hover effects, cursor nhấp nháy |
- **Transitions**: Mượt mà giữa các pha với animation fade-in

## 🧪 Development

### Available Scripts
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
```

### API Endpoints

#### Chat API
```
POST /api/chat
Content-Type: application/json

{
  "message": "Your question",
  "conversationHistory": [...],
  "userId": "user123" (optional)
}
```

#### Document Upload
```
POST /api/documents/upload
Content-Type: multipart/form-data

file: [document file]
userId: user123 (optional)
```

#### Document Search
```
POST /api/documents/search
Content-Type: application/json

{
  "query": "search terms",
  "userId": "user123",
  "limit": 5
}
```

### Environment Variables
```env
# Required
OPENAI_API_KEY=your_api_key
OPENAI_BASE_URL=your_api_endpoint

# Optional
SYSTEM_PROMPT_OVERRIDE=custom prompt
NODE_ENV=development
PORT=3000
```

## 🔧 Customization

### Adding New Intents
Edit `lib/contextOptimizer.js`:
```javascript
function detectIntent(message) {
  const patterns = {
    your_new_intent: /(pattern1|pattern2)/i,
    // ... existing patterns
  };
  // ... rest of function
}
```

### Custom Templates
Add new response templates:
```javascript
const templates = {
  your_new_intent: {
    system: "Custom instructions for this intent",
    response_format: "Custom format guidelines"
  }
};
```

### System Prompt Enhancement
Update `prompts/system.md` với new variables:
```markdown
{{#if new_condition}}
Custom instructions for this condition
{{/if}}
```

## 📈 Monitoring & Analytics

### Console Logs
System provides detailed logging:
- Intent detection results
- Context optimization statistics
- User preference updates
- Document search results
- Performance metrics

### User Data Location
- **Preferences**: `data/preferences/{userId}.json`
- **Documents**: `data/documents/{userId}_*/`
- **Metadata**: `data/documents/{userId}_*.meta.json`

## 🚨 Troubleshooting

### Common Issues

**High token usage:**
- Check conversation summarization is working
- Verify context filtering is enabled
- Monitor log outputs for optimization stats

**Poor response quality:**
- Update system prompt in `prompts/system.md`
- Check user preferences are being applied
- Verify intent detection is working correctly

**Document upload fails:**
- Check file size < 10MB
- Verify supported file formats
- Check `data/documents/` directory permissions

**Slow responses:**
- Monitor context optimization metrics
- Check document search performance
- Verify caching is working

### Debug Mode
Add to `.env`:
```env
DEBUG=true
```

This enables verbose logging for:
- Context optimization steps
- Intent detection details
- User preference updates
- Document processing stages

## 🔒 Bảo mật

✅ **API Key an toàn:**
- API key chỉ lưu ở server-side (`.env`)
- Không bao giờ được gửi đến frontend
- Đã thêm vào `.gitignore` để không commit lên repo

✅ **Input Validation:**
- Kiểm tra độ dài tin nhắn (max 4000 chars)
- Validate format của conversation history
- Sanitize input để tránh injection
- File upload validation và security

✅ **Error Handling:**
- Bắt và xử lý lỗi từ API
- Không expose thông tin nhạy cảm
- Graceful fallbacks cho system failures

## ⚠️ Lưu ý quan trọng về bảo mật

- **KHÔNG BAO GIỜ** commit file `.env` lên Git
- **KHÔNG BAO GIỜ** để API key ở client-side code
- **LUÔN** sử dụng environment variables cho sensitive data
- **KIỂM TRA** kỹ input từ user trước khi xử lý
- **VALIDATE** file uploads để tránh security risks

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Make changes và test thoroughly
4. Commit changes: `git commit -am 'Add feature'`
5. Push to branch: `git push origin feature-name`
6. Submit pull request

### Development Guidelines
- Follow existing code style
- Add comprehensive tests
- Update documentation
- Test all context optimization features
- Verify user preference learning works

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Dependencies

### Core Dependencies
- **Next.js** - React framework
- **React** - UI library
- **OpenAI** - AI API client
- **react-markdown** - Markdown rendering
- **remark-gfm** - GitHub Flavored Markdown

### Built-in Node.js Modules
- **fs/promises** - File system operations
- **path** - Path utilities
- **crypto** - Hashing utilities

## 📞 Support

For support and questions:
- Check [CONTEXT_FEATURES.md](./CONTEXT_FEATURES.md) for detailed feature documentation
- Review troubleshooting section above
- Check console logs for debugging information
- Verify environment configuration

---

**Built with ❤️ using Next.js, React, và Advanced AI Context Optimization**