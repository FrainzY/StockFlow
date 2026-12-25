package middleware

import (
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
)

func TestRateLimiterBlocksExcessRequests(t *testing.T) {
	gin.SetMode(gin.TestMode)

	limiter := NewRateLimiter(2, time.Minute)

	router := gin.New()
	router.GET("/test", limiter.Middleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	for i := 1; i <= 3; i++ {
		recorder := httptest.NewRecorder()
		request := httptest.NewRequest(http.MethodGet, "/test", nil)

		router.ServeHTTP(recorder, request)

		if i <= 2 && recorder.Code != http.StatusOK {
			t.Fatalf("request %d: expected 200, got %d", i, recorder.Code)
		}

		if i == 3 && recorder.Code != http.StatusTooManyRequests {
			t.Fatalf("request %d: expected 429, got %d", i, recorder.Code)
		}
	}
}

func TestRateLimiterAllowsRequestsAfterWindow(t *testing.T) {
	gin.SetMode(gin.TestMode)

	limiter := NewRateLimiter(1, 50*time.Millisecond)

	router := gin.New()
	router.GET("/test", limiter.Middleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	first := httptest.NewRecorder()
	router.ServeHTTP(first, httptest.NewRequest(http.MethodGet, "/test", nil))

	if first.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", first.Code)
	}

	second := httptest.NewRecorder()
	router.ServeHTTP(second, httptest.NewRequest(http.MethodGet, "/test", nil))

	if second.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429, got %d", second.Code)
	}

	time.Sleep(70 * time.Millisecond)

	third := httptest.NewRecorder()
	router.ServeHTTP(third, httptest.NewRequest(http.MethodGet, "/test", nil))

	if third.Code != http.StatusOK {
		t.Fatalf("expected 200 after window, got %d", third.Code)
	}
}

func TestRateLimiterConcurrentRequests(t *testing.T) {
	gin.SetMode(gin.TestMode)

	const (
		limit       = 10
		concurrency = 50
	)

	limiter := NewRateLimiter(limit, time.Minute)

	router := gin.New()
	router.GET("/test", limiter.Middleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	var wg sync.WaitGroup
	var mu sync.Mutex
	successCount := 0
	limitedCount := 0

	for i := 0; i < concurrency; i++ {
		wg.Add(1)

		go func() {
			defer wg.Done()

			recorder := httptest.NewRecorder()
			request := httptest.NewRequest(http.MethodGet, "/test", nil)

			router.ServeHTTP(recorder, request)

			mu.Lock()
			defer mu.Unlock()

			switch recorder.Code {
			case http.StatusOK:
				successCount++
			case http.StatusTooManyRequests:
				limitedCount++
			}
		}()
	}

	wg.Wait()

	if successCount != limit {
		t.Errorf("expected %d successful requests, got %d", limit, successCount)
	}

	if limitedCount != concurrency-limit {
		t.Errorf("expected %d limited requests, got %d", concurrency-limit, limitedCount)
	}
}
