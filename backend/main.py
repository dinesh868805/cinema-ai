from fastapi import FastAPI, UploadFile, File, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np
import base64
import json
from luts import apply_cinematic_lut, build_lut
from style_transfer import apply_style_effects

app = FastAPI(title="Cinema AI Stylizer")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DIRECTOR_PRESETS = {
    "nolan": {"name": "Nolan", "description": "Teal-orange grade, deep contrast", "drama": 85, "suspense": 70, "heroic": 60, "saturation": 40, "vignette": 75, "grain": 30, "color_temp": -15},
    "villeneuve": {"name": "Villeneuve", "description": "Muted palette, oppressive atmosphere", "drama": 70, "suspense": 90, "heroic": 30, "saturation": 25, "vignette": 85, "grain": 45, "color_temp": -30},
    "bay": {"name": "Michael Bay", "description": "Golden hour, maximum saturation", "drama": 100, "suspense": 40, "heroic": 100, "saturation": 90, "vignette": 40, "grain": 10, "color_temp": 25},
    "kubrick": {"name": "Kubrick", "description": "Cold blue cast, sterile perfection", "drama": 65, "suspense": 95, "heroic": 20, "saturation": 20, "vignette": 50, "grain": 20, "color_temp": -40},
    "tarantino": {"name": "Tarantino", "description": "Punchy primaries, retro warmth", "drama": 80, "suspense": 60, "heroic": 75, "saturation": 80, "vignette": 30, "grain": 50, "color_temp": 10},
}


def decode_base64_image(b64_string: str) -> np.ndarray:
    if "," in b64_string:
        b64_string = b64_string.split(",")[1]
    img_bytes = base64.b64decode(b64_string)
    img_array = np.frombuffer(img_bytes, dtype=np.uint8)
    return cv2.imdecode(img_array, cv2.IMREAD_COLOR)


def encode_image_base64(img: np.ndarray, quality: int = 85) -> str:
    encode_params = [cv2.IMWRITE_JPEG_QUALITY, quality]
    _, buffer = cv2.imencode(".jpg", img, encode_params)
    b64 = base64.b64encode(buffer).decode("utf-8")
    return f"data:image/jpeg;base64,{b64}"


def process_frame(frame: np.ndarray, params: dict) -> np.ndarray:
    drama = params.get("drama", 50) / 100.0
    suspense = params.get("suspense", 50) / 100.0
    heroic = params.get("heroic", 50) / 100.0
    saturation = params.get("saturation", 50) / 100.0
    vignette_strength = params.get("vignette", 50) / 100.0
    grain_amount = params.get("grain", 20) / 100.0
    color_temp = params.get("color_temp", 0)

    result = frame.copy().astype(np.float32)

    if color_temp != 0:
        shift = abs(color_temp) * 0.8
        if color_temp > 0:
            result[:, :, 2] = np.clip(result[:, :, 2] + shift, 0, 255)
            result[:, :, 0] = np.clip(result[:, :, 0] - shift * 0.4, 0, 255)
        else:
            result[:, :, 0] = np.clip(result[:, :, 0] + shift, 0, 255)
            result[:, :, 2] = np.clip(result[:, :, 2] - shift * 0.4, 0, 255)

    hsv = cv2.cvtColor(result.astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    sat_factor = 0.2 + saturation * 1.8
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * sat_factor, 0, 255)
    result = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)

    lut = build_lut(drama)
    result = apply_cinematic_lut(result.astype(np.uint8), lut).astype(np.float32)

    if heroic > 0.1:
        shadows_mask = result < 128
        highlights_mask = result >= 128
        result[:, :, 0][shadows_mask[:, :, 0]] = np.clip(result[:, :, 0][shadows_mask[:, :, 0]] + heroic * 25, 0, 255)
        result[:, :, 1][shadows_mask[:, :, 1]] = np.clip(result[:, :, 1][shadows_mask[:, :, 1]] + heroic * 15, 0, 255)
        result[:, :, 2][highlights_mask[:, :, 2]] = np.clip(result[:, :, 2][highlights_mask[:, :, 2]] + heroic * 20, 0, 255)
        result[:, :, 1][highlights_mask[:, :, 1]] = np.clip(result[:, :, 1][highlights_mask[:, :, 1]] - heroic * 8, 0, 255)

    h, w = result.shape[:2]
    combined_vignette = max(suspense * 0.7 + vignette_strength * 0.3, 0)
    if combined_vignette > 0.05:
        Y, X = np.ogrid[:h, :w]
        cx, cy = w / 2, h / 2
        dist = np.sqrt(((X - cx) / cx) ** 2 + ((Y - cy) / cy) ** 2)
        vignette = 1 - combined_vignette * np.clip(dist, 0, 1) ** 1.5
        vignette = vignette[:, :, np.newaxis]
        result = result * vignette

    if grain_amount > 0.02:
        grain = np.random.normal(0, grain_amount * 30, result.shape)
        result = result + grain

    return np.clip(result, 0, 255).astype(np.uint8)


@app.get("/presets")
async def get_presets():
    return DIRECTOR_PRESETS


@app.post("/process/frame")
async def process_single_frame(payload: dict):
    try:
        frame = decode_base64_image(payload.get("image"))
        processed = process_frame(frame, payload.get("params", {}))
        return {"success": True, "image": encode_image_base64(processed)}
    except Exception as e:
        return {"success": False, "error": str(e)}


@app.post("/process/upload")
async def process_uploaded_image(file: UploadFile = File(...), params: str = "{}"):
    try:
        contents = await file.read()
        np_arr = np.frombuffer(contents, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        processed = process_frame(frame, json.loads(params))
        return {"success": True, "image": encode_image_base64(processed, quality=92)}
    except Exception as e:
        return {"success": False, "error": str(e)}


@app.websocket("/ws/stream")
async def websocket_stream(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            payload = json.loads(data)
            frame = decode_base64_image(payload["image"])
            processed = process_frame(frame, payload.get("params", {}))
            await websocket.send_text(json.dumps({"image": encode_image_base64(processed, quality=80)}))
    except WebSocketDisconnect:
        print("Client disconnected")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "Cinema AI Stylizer"}