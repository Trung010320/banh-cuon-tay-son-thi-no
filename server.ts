import { createHash } from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import { z } from 'zod';
import {
  adminUpdateOrderStatus,
  createAdminCategory,
  createAdminProduct,
  createOrderServerAuthoritative,
  deleteAdminCategory,
  deleteAdminProduct,
  getAdminDashboardData,
  getProductBySlug,
  getPublicCatalog,
  getStoreSettings,
  listAdminCategories,
  listAdminCustomers,
  listAdminOrders,
  listAdminProducts,
  trackOrderPublic,
  updateAdminCategory,
  updateAdminProduct,
  updateStoreSettings,
} from './src/db/queries.ts';
import { AuthRequest, requireAdmin, requireAuth } from './src/middleware/auth.ts';
import { OrderStatus } from './src/lib/commerce.ts';
import { OrderInputError, RequestReplay } from './src/lib/orders.ts';
import { ownerEmails } from './src/lib/roles.ts';
import { SlidingWindowLimiter } from './src/lib/rateLimit.ts';
import { closePool } from './src/db/index.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Vui lòng nhập họ tên người nhận (ít nhất 2 ký tự).').max(100),
  customerPhone: z.string().trim().min(9, 'Vui lòng nhập số điện thoại hợp lệ.').max(20),
  deliveryAddress: z.string().trim().min(5, 'Vui lòng nhập địa chỉ giao hàng chi tiết.').max(300),
  orderNote: z.string().max(500).optional(),
  paymentMethod: z.enum(['cod', 'bank_transfer']),
  expectedTotal: z.number().int().min(0).optional(),
  requestId: z.string().min(16).max(64).optional(),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(99),
        optionIds: z.array(z.number().int().positive()).default([]),
        itemNote: z.string().max(200).optional(),
      }),
    )
    .min(1, 'Giỏ hàng cần có ít nhất 1 món.'),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().max(500).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

const productSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(2).max(160),
  description: z.string().max(1000).default(''),
  ingredients: z.string().max(1000).default(''),
  price: z.number().int().min(0).max(50000000),
  imageUrl: z.string().max(500).default(''),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).optional(),
  options: z
    .array(
      z.object({
        groupName: z.string().trim().min(1).max(80),
        name: z.string().trim().min(1).max(120),
        extraPrice: z.number().int().min(0).max(10000000),
      }),
    )
    .optional(),
});

const settingsSchema = z.object({
  brandName: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(200),
  heroTitle: z.string().trim().min(2).max(200),
  heroSubtitle: z.string().trim().min(2).max(600),
  address: z.string().trim().min(2).max(300),
  hotline: z.string().trim().min(4).max(40),
  zaloUrl: z.string().trim().max(300),
  facebookUrl: z.string().trim().max(300),
  googleMapsUrl: z.string().trim().max(500),
  bankName: z.string().trim().max(120),
  bankAccountNumber: z.string().trim().max(80),
  bankAccountHolder: z.string().trim().max(120),
  defaultShippingFee: z.number().int().min(0).max(500000),
  freeShippingThreshold: z.number().int().min(0).max(5000000),
});

const orderCreateLimiter = new SlidingWindowLimiter(10 * 60_000, 15);
const orderTrackLimiter = new SlidingWindowLimiter(5 * 60_000, 20);
const orderReplay = new RequestReplay<Awaited<ReturnType<typeof createOrderServerAuthoritative>>>(10 * 60_000);

/** The same request id with the same order in it is the same order; anything else is a new one. */
function orderKey(body: unknown): string {
  return createHash('sha256').update(JSON.stringify(body)).digest('hex');
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers (keep iframe embed compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Lightweight liveness/readiness endpoint (does not probe DB on startup)
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ status: 'ok', uptime: Math.round(process.uptime()) });
  });

  // Public SEO endpoints
  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n'),
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const baseUrl =
        process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
      const catalog = await getPublicCatalog();
      const staticUrls = ['/', '/menu', '/checkout', '/track'];
      const productUrls = catalog.products.map((p) => `/menu/${p.slug}`);
      const allUrls = [...staticUrls, ...productUrls];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (u) => `  <url>
    <loc>${baseUrl}${u}</loc>
    <changefreq>${u === '/' || u === '/menu' ? 'daily' : 'weekly'}</changefreq>
  </url>`,
  )
  .join('\n')}
</urlset>`;
      res.type('application/xml').send(xml);
    } catch (error) {
      res.status(500).type('text/plain').send('Error generating sitemap');
    }
  });

  // Public Catalog & Order APIs
  app.get('/api/catalog', async (_req, res) => {
    try {
      const catalog = await getPublicCatalog();
      res.setHeader('Cache-Control', 'no-cache');
      res.json(catalog);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Không thể tải thực đơn.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/products/:slug', async (req, res) => {
    try {
      const product = await getProductBySlug(req.params.slug);
      if (!product) {
        return res.status(404).json({ error: 'Không tìm thấy món ăn này.' });
      }
      const settings = await getStoreSettings();
      res.setHeader('Cache-Control', 'no-cache');
      res.json({ product, settings });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Không thể tải thông tin món.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/orders', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const limit = orderCreateLimiter.check(getClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      return res.status(429).json({
        error: `Bạn gửi quá nhiều yêu cầu đặt hàng. Vui lòng thử lại sau ${limit.retryAfterSeconds} giây.`,
      });
    }

    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Dữ liệu đặt hàng không hợp lệ.',
      });
    }

    try {
      const { requestId, ...input } = parsed.data;
      const work = () => createOrderServerAuthoritative(input);
      const created = await (requestId ? orderReplay.run(orderKey(req.body), work) : work());
      res.status(201).json({ order: created });
    } catch (error: unknown) {
      if (error instanceof OrderInputError) {
        return res.status(error.status).json({ error: error.message, code: error.code });
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Không thể tạo đơn hàng.',
      });
    }
  });

  // POST with the code and the phone digits in the body, so they never reach a URL, a history or an access log.
  app.post('/api/orders/track', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const limit = orderTrackLimiter.check(getClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      return res.status(429).json({
        error: `Bạn tra cứu quá nhanh. Vui lòng thử lại sau ${limit.retryAfterSeconds} giây.`,
      });
    }

    const code = String(req.body?.code || '').trim();
    const last4 = String(req.body?.last4 || '').trim();
    if (!code || !last4) {
      return res.status(400).json({
        error: 'Vui lòng nhập đầy đủ mã đơn hàng và 4 số cuối điện thoại.',
      });
    }

    try {
      const result = await trackOrderPublic(code, last4);
      if (!result.found) {
        return res.status(404).json({ error: result.error });
      }
      res.json({ order: result.order });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Lỗi tra cứu đơn hàng.';
      res.status(500).json({ error: message });
    }
  });

  // Auth verification route
  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ profile: req.profile });
  });

  // Protected Admin APIs
  app.get('/api/admin/dashboard', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const data = await getAdminDashboardData();
      res.json(data);
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Lỗi tải thống kê.',
      });
    }
  });

  app.get('/api/admin/orders', requireAuth, requireAdmin, async (req, res) => {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const list = await listAdminOrders(status);
      res.json({ orders: list });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Lỗi tải đơn hàng.',
      });
    }
  });

  app.patch(
    '/api/admin/orders/:id/status',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = Number(req.params.id);
      const statusSchema = z.object({
        status: z.enum([
          'pending',
          'confirmed',
          'preparing',
          'delivering',
          'completed',
          'cancelled',
        ]),
      });
      const parsed = statusSchema.safeParse(req.body);
      if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
        return res.status(400).json({ error: 'Thông tin cập nhật không hợp lệ.' });
      }
      try {
        const updated = await adminUpdateOrderStatus(
          id,
          parsed.data.status as OrderStatus,
        );
        res.json({ order: updated });
      } catch (error: unknown) {
        const msg =
          error instanceof Error ? error.message : 'Lỗi cập nhật trạng thái.';
        res.status(400).json({ error: msg });
      }
    },
  );

  app.get('/api/admin/categories', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const list = await listAdminCategories();
      res.json({ categories: list });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Lỗi tải danh mục.',
      });
    }
  });

  app.post('/api/admin/categories', requireAuth, requireAdmin, async (req, res) => {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Tên danh mục không hợp lệ.' });
    }
    try {
      const created = await createAdminCategory(parsed.data);
      res.status(201).json({ category: created });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Không thể tạo danh mục.',
      });
    }
  });

  app.put('/api/admin/categories/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const parsed = categorySchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      return res.status(400).json({ error: 'Dữ liệu danh mục không hợp lệ.' });
    }
    try {
      const updated = await updateAdminCategory(id, parsed.data);
      if (!updated) return res.status(404).json({ error: 'Không tìm thấy danh mục.' });
      res.json({ category: updated });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Không thể cập nhật danh mục.',
      });
    }
  });

  app.delete(
    '/api/admin/categories/:id',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID danh mục không hợp lệ.' });
      }
      try {
        await deleteAdminCategory(id);
        res.json({ ok: true });
      } catch (error: unknown) {
        res.status(400).json({
          error: error instanceof Error ? error.message : 'Không thể xóa danh mục.',
        });
      }
    },
  );

  app.get('/api/admin/products', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const list = await listAdminProducts();
      res.json({ products: list });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Lỗi tải sản phẩm.',
      });
    }
  });

  app.post('/api/admin/products', requireAuth, requireAdmin, async (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Dữ liệu sản phẩm không hợp lệ.',
      });
    }
    try {
      const created = await createAdminProduct(parsed.data);
      res.status(201).json({ product: created });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Không thể tạo sản phẩm.',
      });
    }
  });

  app.put('/api/admin/products/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const parsed = productSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID sản phẩm không hợp lệ.' });
    }
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Dữ liệu sản phẩm không hợp lệ.',
      });
    }
    try {
      const updated = await updateAdminProduct(id, parsed.data);
      if (!updated) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
      res.json({ product: updated });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Không thể cập nhật sản phẩm.',
      });
    }
  });

  app.delete(
    '/api/admin/products/:id',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID sản phẩm không hợp lệ.' });
      }
      try {
        const result = await deleteAdminProduct(id);
        res.json({ ok: true, ...result });
      } catch (error: unknown) {
        res.status(500).json({
          error: error instanceof Error ? error.message : 'Không thể xóa sản phẩm.',
        });
      }
    },
  );

  app.get('/api/admin/customers', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const list = await listAdminCustomers();
      res.json({ customers: list });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Lỗi tải danh sách khách hàng.',
      });
    }
  });

  app.get('/api/admin/settings', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const settings = await getStoreSettings();
      res.json({ settings });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Lỗi tải cấu hình cửa hàng.',
      });
    }
  });

  app.put('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Cấu hình cửa hàng không hợp lệ.',
      });
    }
    try {
      const updated = await updateStoreSettings(parsed.data);
      res.json({ settings: updated });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Không thể lưu cấu hình.',
      });
    }
  });

  // Return clean JSON 404 for unknown API endpoints
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint không tồn tại.' });
  });

  // Catch malformed JSON bodies and unexpected errors as JSON
  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (req.path.startsWith('/api/')) {
        console.error('Unhandled API error:', err);
        return res.status(400).json({
          error: 'Dữ liệu yêu cầu không hợp lệ hoặc xảy ra lỗi máy chủ.',
        });
      }
      next(err);
    },
  );

  // Frontend middleware (Vite in dev, dist static in production)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
    if (ownerEmails(process.env.ADMIN_EMAIL).length === 0) {
      console.warn('ADMIN_EMAIL is empty: nobody can open the admin page until it is set.');
    }
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
