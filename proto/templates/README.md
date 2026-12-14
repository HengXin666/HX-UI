# quiet 皮肤页面模板画廊 (一次性原型)

六个产品页模板 (产品页, 登录注册, 控制台, 列表详情, 设置, 对话), 只用 `src/` 里的组件, `data-skin="quiet"` + `data-theme="ink"`, 亮暗都可切换; 间距与容器宽度是 `proto.css` 顶部的 CSS 变量, 准备以后升成令牌

```bash
npx vite build --config proto/templates/vite.config.ts && npx vite preview --config proto/templates/vite.config.ts
# 开发: npx vite --config proto/templates/vite.config.ts; 端口 TPL_PORT (默认 5391), 前缀 TPL_BASE (默认 /proxy/hx-ui-templates/)
```

页面在 URL hash 里: `#/product`, `#/auth?tab=register`, `#/console`, `#/list?id=BC-2481&status=待处理`, `#/settings`, `#/chat`; `?mode=light|dark` 切亮暗
