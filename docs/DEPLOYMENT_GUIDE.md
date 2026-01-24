# 🚀 Deployment Guide

This guide will help you complete the setup and deploy Random Chinchilla API to Vercel.

## ✅ What's Already Done

- ✅ Next.js project configured with TypeScript and App Router
- ✅ API endpoints implemented (`/api/random` and `/api/random/info`)
- ✅ Frontend with documentation and tester created
- ✅ Cloudinary upload script ready
- ✅ Git repository initialized
- ✅ All files committed

## 📋 Remaining Steps

### Step 1: Cloudinary Setup (Required)

1. **Register on Cloudinary:**
   - Go to https://cloudinary.com/users/register_free
   - Create a free account (25GB storage free)

2. **Get credentials:**
   - After registration, go to Dashboard
   - Copy:
     - Cloud Name
     - API Key
     - API Secret

3. **Create `.env.local` file:**
   
   ```bash
   cp .env.local.example .env.local
   ```

4. **Fill in `.env.local` with your credentials:**
   
   ```env
   CLOUDINARY_CLOUD_NAME=your_actual_cloud_name
   CLOUDINARY_API_KEY=your_actual_api_key
   CLOUDINARY_API_SECRET=your_actual_api_secret
   ```

### Step 2: Upload Images to Cloudinary

After setting up `.env.local`:

```bash
npm run upload
```

This script will:
- Upload ~37+ WebP images to Cloudinary
- Update `public/metadata.json` with Cloudinary URLs
- Take about 5-10 minutes

**Note:** You can skip this step and deploy to Vercel first to test the API (images won't be available, but the API structure will work).

### Step 3: Local Testing (Optional)

Start dev server:

```bash
npm run dev
```

Open http://localhost:3000 and test the API through the web interface.

### Step 4: Push to GitHub

1. **Create repository on GitHub:**
   - Go to https://github.com/new
   - Name the repository (e.g., `random-chinchilla-api`)
   - **DO NOT** add README, .gitignore or license (they already exist)

2. **Push code to GitHub:**

   ```bash
   git remote add origin https://github.com/your-username/random-chinchilla-api.git
   git branch -M main
   git push -u origin main
   ```

### Step 5: Deploy to Vercel

1. **Go to Vercel:**
   - Visit https://vercel.com
   - Sign in with GitHub

2. **Import project:**
   - Click "Add New" → "Project"
   - Select your GitHub repository `random-chinchilla-api`
   - Vercel will automatically detect Next.js

3. **Configure Environment Variables:**
   
   Before deploying, add environment variables:
   
   - `CLOUDINARY_CLOUD_NAME` = your cloud name
   - `CLOUDINARY_API_KEY` = your api key
   - `CLOUDINARY_API_SECRET` = your api secret

4. **Deploy:**
   - Click "Deploy"
   - Wait for completion (2-3 minutes)
   - Get your site URL (e.g., `chinchilla-wiki-api.vercel.app`)

### Step 6: Verify It Works

1. Open your Vercel URL
2. Try the testers for `/api/random` and `/api/random/info`
3. Make sure images load (if you completed Cloudinary upload)

## 🎉 Done!

Your API is now available at:
- Documentation: `https://your-domain.vercel.app`
- API: `https://your-domain.vercel.app/api/random`
- API Info: `https://your-domain.vercel.app/api/random/info`

## 🔄 Updates

For any code changes:

```bash
git add .
git commit -m "Description of changes"
git push
```

Vercel will automatically deploy the new version!

## 🐛 Troubleshooting

### Issue: API returns 404

**Solution:** Make sure `public/metadata.json` has entries with `webpFile !== null`

### Issue: Images don't load

**Solution:** 
1. Check that you ran `npm run upload`
2. Check Environment Variables in Vercel Dashboard
3. Make sure Cloudinary credentials are correct

### Issue: Build error on Vercel

**Solution:**
1. Check build logs in Vercel Dashboard
2. Make sure all dependencies are installed
3. Try building locally: `npm run build`

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [Cloudinary Documentation](https://cloudinary.com/documentation)

## 💡 Next Steps

After successful deployment you can:

1. Add custom domain in Vercel
2. Set up Vercel Analytics
3. Add rate limiting
4. Create OpenAPI/Swagger documentation
5. Add more endpoints (e.g., list all images)

---

Good luck with deployment! 🚀
