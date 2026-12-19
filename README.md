# Object Detection Lab

Browser-based object detection (YOLO11 models exported to ONNX, run with ONNX Runtime Web) for three objects: book, calculator and perfume. Features: image detection, live camera detection, adjustable confidence threshold, detection history saved in Supabase.

## Run locally
1. Install Node.js, then in this folder run `npm start`.
2. Open http://localhost:3000

## Database (Supabase)
1. Create a project at supabase.com.
2. SQL Editor -> New query -> paste `supabase/schema.sql` -> Run.
3. Project Settings -> API: copy the Project URL and the anon public key into `public/config.js`.
   (Never put the service_role key in this repo.)

## Deploy
Push to GitHub; Vercel redeploys automatically (output directory: `public`).

## Structure
- `public/` website (index.html, history.html, app.js, camera.js, detector.js, models/)
- `api/models.js` model list endpoint, `models.json` model definitions
- `supabase/schema.sql` database tables and access rules
