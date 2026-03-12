package handler

import (
	"fmt"
	"html"
	"log/slog"
	"net/http"
	"strings"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/service"
	"github.com/gin-gonic/gin"
)

type ShareHandler struct {
	service *service.ShareService
}

func NewShareHandler(service *service.ShareService) *ShareHandler {
	return &ShareHandler{service: service}
}

func (h *ShareHandler) ListShares(c *gin.Context) {
	shares, err := h.service.GetAll(c.Request.Context())
	if err != nil {
		slog.Error("failed to list shares", "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	if shares == nil {
		shares = []model.PublicShare{}
	}

	c.JSON(http.StatusOK, gin.H{"shares": shares})
}

func (h *ShareHandler) CreateShare(c *gin.Context) {
	var req service.CreateShareRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		ErrorResponse(c, http.StatusBadRequest, "BAD_REQUEST", "invalid request body")
		return
	}

	callerTsID, _ := c.Get("caller_tailscale_id")
	createdBy, _ := callerTsID.(string)

	share, err := h.service.Create(c.Request.Context(), req, createdBy)
	if err != nil {
		slog.Error("failed to create share", "err", err)
		ErrorResponse(c, http.StatusBadRequest, "BAD_REQUEST", "failed to create share")
		return
	}

	c.JSON(http.StatusCreated, share)
}

func (h *ShareHandler) DeleteShare(c *gin.Context) {
	id := c.Param("id")

	if err := h.service.Delete(c.Request.Context(), id); err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "share not found")
		return
	}

	c.Status(http.StatusNoContent)
}

func (h *ShareHandler) AccessShare(c *gin.Context) {
	shareID := c.Param("shareId")

	share, content, err := h.service.Access(c.Request.Context(), shareID)
	if err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "share not found")
		return
	}

	contentMap, ok := content.(map[string]any)
	if !ok {
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to resolve content")
		return
	}

	if contentMap["type"] == "file" {
		storagePath, _ := contentMap["storagePath"].(string)
		filename, _ := contentMap["filename"].(string)
		if storagePath == "" {
			ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "file not available")
			return
		}
		c.FileAttachment(storagePath, filename)
		return
	}

	wantHTML := strings.Contains(c.GetHeader("Accept"), "text/html")
	if wantHTML {
		text, _ := contentMap["text"].(string)
		c.Data(http.StatusOK, "text/html; charset=utf-8", []byte(renderSharePage(share, text)))
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"share":   share,
		"content": content,
	})
}

func renderSharePage(share *model.PublicShare, text string) string {
	escaped := html.EscapeString(text)
	name := html.EscapeString(share.Name)

	return fmt.Sprintf(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>%s — Locus Share</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{min-height:100vh;display:flex;align-items:center;justify-content:center;
  background:#0a0a0f;color:#e0e0e8;font-family:'JetBrains Mono',monospace;padding:20px}
.card{max-width:640px;width:100%%;background:#12121a;border:1px solid rgba(0,240,255,.12);
  border-radius:12px;overflow:hidden}
.header{padding:20px 24px;border-bottom:1px solid rgba(0,240,255,.08);
  display:flex;align-items:center;gap:12px}
.logo{width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(135deg,rgba(0,240,255,.15),rgba(160,80,255,.15));
  font-weight:700;font-size:14px;color:#0ff}
.header-text h1{font-size:11px;letter-spacing:3px;color:#0ff;font-weight:900}
.header-text p{font-size:8px;color:#666;margin-top:2px;letter-spacing:1.5px}
.content{padding:24px}
.content pre{white-space:pre-wrap;word-break:break-word;font-size:13px;line-height:1.7;
  color:#d0d0d8;background:rgba(0,0,0,.3);border:1px solid rgba(0,240,255,.06);
  border-radius:8px;padding:16px;max-height:60vh;overflow-y:auto}
.footer{padding:14px 24px;border-top:1px solid rgba(0,240,255,.06);
  display:flex;align-items:center;justify-content:space-between}
.footer span{font-size:9px;color:#444;letter-spacing:1px}
.copy-btn{background:rgba(0,240,255,.08);color:#0ff;border:1px solid rgba(0,240,255,.2);
  border-radius:6px;padding:8px 16px;font-size:10px;font-weight:700;letter-spacing:2px;
  cursor:pointer;font-family:inherit;transition:all .15s}
.copy-btn:hover{background:rgba(0,240,255,.15)}
.copy-btn:active{transform:scale(.97)}
</style>
</head>
<body>
<div class="card">
  <div class="header">
    <div class="logo">L</div>
    <div class="header-text">
      <h1>LOCUS SHARE</h1>
      <p>CLIPBOARD &middot; %s</p>
    </div>
  </div>
  <div class="content">
    <pre id="text">%s</pre>
  </div>
  <div class="footer">
    <span>ACCESSED %d TIMES</span>
    <button class="copy-btn" onclick="copyText()">COPY</button>
  </div>
</div>
<script>
function copyText(){
  var t=document.getElementById('text').textContent;
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(done).catch(fallback);
  }else{fallback();}
  function fallback(){
    var a=document.createElement('textarea');a.value=t;
    a.style.position='fixed';a.style.opacity='0';
    document.body.appendChild(a);a.select();document.execCommand('copy');
    document.body.removeChild(a);done();
  }
  function done(){
    var b=document.querySelector('.copy-btn');b.textContent='COPIED';
    setTimeout(function(){b.textContent='COPY';},2000);
  }
}
</script>
</body>
</html>`, name, name, escaped, share.AccessCount)
}
