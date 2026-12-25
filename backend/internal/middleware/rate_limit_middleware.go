package middleware

import (
	"math"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

type rateLimitEntry struct {
	count       int
	windowStart time.Time
}

type RateLimiter struct {
	mu          sync.Mutex
	entries     map[string]*rateLimitEntry
	limit       int
	window      time.Duration
	nextCleanup time.Time
}

func NewRateLimiter(limit int, window time.Duration) *RateLimiter {
	if limit <= 0 {
		panic("rate limit harus lebih dari 0")
	}

	if window <= 0 {
		panic("rate limit window harus lebih dari 0")
	}

	return &RateLimiter{
		entries:     make(map[string]*rateLimitEntry),
		limit:       limit,
		window:      window,
		nextCleanup: time.Now().Add(time.Minute),
	}
}

func (rl *RateLimiter) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()
		now := time.Now()

		rl.mu.Lock()

		// Bersihkan entry kedaluwarsa secara berkala.
		if !now.Before(rl.nextCleanup) {
			for clientIP, entry := range rl.entries {
				if now.Sub(entry.windowStart) >= rl.window {
					delete(rl.entries, clientIP)
				}
			}

			rl.nextCleanup = now.Add(time.Minute)
		}

		entry, exists := rl.entries[ip]

		if !exists || now.Sub(entry.windowStart) >= rl.window {
			rl.entries[ip] = &rateLimitEntry{
				count:       1,
				windowStart: now,
			}

			rl.mu.Unlock()
			c.Next()
			return
		}

		if entry.count >= rl.limit {
			retryAfter := rl.window - now.Sub(entry.windowStart)
			retrySeconds := int(math.Ceil(retryAfter.Seconds()))

			rl.mu.Unlock()

			c.Header("Retry-After", strconv.Itoa(retrySeconds))
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"status":  "error",
				"message": "Terlalu banyak request. Silakan coba lagi nanti.",
			})
			return
		}

		entry.count++

		rl.mu.Unlock()

		c.Next()
	}
}
