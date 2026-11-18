import os
import base64
from collections import deque
import numpy as np
from PIL import Image

def remove_black_background(im: Image.Image, black_thresh=14.0, edge_thresh=45.0) -> Image.Image:
    im_rgb = im.convert('RGB')
    arr = np.array(im_rgb, dtype=np.float32)
    h, w, _ = arr.shape
    
    max_c = np.max(arr, axis=2)
    is_black = max_c <= black_thresh
    
    # BFS flood fill from all 4 borders to isolate exterior background
    exterior_mask = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_black[0, x] and not exterior_mask[0, x]:
            exterior_mask[0, x] = True
            q.append((0, x))
        if is_black[h - 1, x] and not exterior_mask[h - 1, x]:
            exterior_mask[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_black[y, 0] and not exterior_mask[y, 0]:
            exterior_mask[y, 0] = True
            q.append((y, 0))
        if is_black[y, w - 1] and not exterior_mask[y, w - 1]:
            exterior_mask[y, w - 1] = True
            q.append((y, w - 1))
            
    while q:
        cy, cx = q.popleft()
        for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w:
                if is_black[ny, nx] and not exterior_mask[ny, nx]:
                    exterior_mask[ny, nx] = True
                    q.append((ny, nx))
                    
    alpha = np.ones((h, w), dtype=np.float32)
    alpha[exterior_mask] = 0.0
    
    # Smooth edge transition zone
    transition = (~exterior_mask) & (max_c < edge_thresh)
    alpha[transition] = np.clip(
        (max_c[transition] - (black_thresh - 4.0)) / (edge_thresh - (black_thresh - 4.0)),
        0.0,
        1.0,
    )
    
    # Un-premultiply RGB to eliminate dark fringing / halo
    fg = np.zeros_like(arr)
    for c in range(3):
        fg[:, :, c] = np.where(
            alpha > 0.01,
            np.clip(arr[:, :, c] / np.maximum(alpha, 0.05), 0, 255),
            0,
        )
        
    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[:, :, :3] = np.uint8(np.round(fg))
    out[:, :, 3] = np.uint8(np.round(alpha * 255.0))
    
    out_img = Image.fromarray(out, mode='RGBA')
    bbox = out_img.getbbox()
    if bbox:
        pad = 16
        crop_box = (
            max(0, bbox[0] - pad),
            max(0, bbox[1] - pad),
            min(w, bbox[2] + pad),
            min(h, bbox[3] + pad),
        )
        return out_img.crop(crop_box)
    return out_img

def main():
    print('Processing Master High-Res Logo from src/assets/logo.png...')
    master_im = Image.open('src/assets/logo.png')
    trans_logo = remove_black_background(master_im)
    
    # Save back to src/assets/logo.png
    trans_logo.save('src/assets/logo.png', 'PNG', optimize=True)
    print(f'✔ Saved transparent src/assets/logo.png ({trans_logo.size[0]}x{trans_logo.size[1]})')
    
    os.makedirs('mobile-app/assets', exist_ok=True)
    
    # 1. Standard mobile dimensions
    target_ratio = trans_logo.width / trans_logo.height
    mobile_w = 753
    mobile_h = int(round(mobile_w / target_ratio))
    mobile_resized = trans_logo.resize((mobile_w, mobile_h), Image.Resampling.LANCZOS)
    
    canvas = Image.new('RGBA', (753, 289), (0, 0, 0, 0))
    offset_x = (753 - mobile_w) // 2
    offset_y = (289 - mobile_h) // 2
    canvas.paste(mobile_resized, (offset_x, offset_y), mobile_resized)
    
    canvas.save('mobile-app/assets/videep-logo.png', 'PNG', optimize=True)
    canvas.save('mobile-app/assets/logo.png', 'PNG', optimize=True)
    canvas.save('mobile-app/assets/videep-logo-transparent.png', 'PNG', optimize=True)
    canvas.save('mobile-app/assets/videep-logo-cropped.png', 'PNG', optimize=True)
    print('✔ Saved mobile-app/assets/videep-logo.png and variants')
    
    # 2. Adaptive Icon (1024 x 1024) - Android adaptive icon safe zone
    icon_canvas = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    adapt_w = 660
    adapt_h = int(round(adapt_w / target_ratio))
    adapt_logo = trans_logo.resize((adapt_w, adapt_h), Image.Resampling.LANCZOS)
    icon_canvas.paste(adapt_logo, ((1024 - adapt_w) // 2, (1024 - adapt_h) // 2), adapt_logo)
    icon_canvas.save('mobile-app/assets/adaptive-icon.png', 'PNG', optimize=True)
    icon_canvas.save('mobile-app/assets/icon.png', 'PNG', optimize=True)
    icon_canvas.save('mobile-app/assets/videep-emblem.png', 'PNG', optimize=True)
    print('✔ Saved mobile-app/assets/adaptive-icon.png and emblem')
    
    # 3. Favicon (64 x 64)
    fav_canvas = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    fav_w = 60
    fav_h = int(round(fav_w / target_ratio))
    fav_logo = trans_logo.resize((fav_w, fav_h), Image.Resampling.LANCZOS)
    fav_canvas.paste(fav_logo, ((64 - fav_w) // 2, (64 - fav_h) // 2), fav_logo)
    fav_canvas.save('mobile-app/assets/favicon.png', 'PNG', optimize=True)
    print('✔ Saved mobile-app/assets/favicon.png')
    
    # 4. Splash Screen (1242 x 2688) with clean light slate background (#F8FAFC)
    splash = Image.new('RGBA', (1242, 2688), (248, 250, 252, 255))
    splash_logo_w = 800
    splash_logo_h = int(round(splash_logo_w / target_ratio))
    splash_logo = trans_logo.resize((splash_logo_w, splash_logo_h), Image.Resampling.LANCZOS)
    splash_x = (1242 - splash_logo_w) // 2
    splash_y = (2688 - splash_logo_h) // 2 - 100
    splash.paste(splash_logo, (splash_x, splash_y), splash_logo)
    splash.save('mobile-app/assets/splash.png', 'PNG')
    print('✔ Saved mobile-app/assets/splash.png')
    
    # 5. Generate emblemBase64.ts
    with open('mobile-app/assets/videep-emblem.png', 'rb') as f:
        b64 = base64.b64encode(f.read()).decode('utf-8')
    data_uri = f'data:image/png;base64,{b64}'
    os.makedirs('mobile-app/src/components/common/electric-logo', exist_ok=True)
    with open('mobile-app/src/components/common/electric-logo/emblemBase64.ts', 'w') as out:
        out.write(f'export const VIDEEP_EMBLEM_DATA_URI = "{data_uri}";\n')
    print(f'✔ Generated emblemBase64.ts (length {len(data_uri)})')

    print('\n🎉 ALL LOGO ASSETS CONVERTED TO CLEAN TRANSPARENT BACKGROUND SUCCESSFULLY!')

if __name__ == '__main__':
    main()
