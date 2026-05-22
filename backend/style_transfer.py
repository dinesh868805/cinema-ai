import numpy as np
import cv2


def apply_style_effects(frame: np.ndarray, params: dict) -> np.ndarray:
    result = frame.copy()
    result = add_letterbox(result, bar_height_ratio=0.04)
    drama = params.get("drama", 50) / 100.0
    heroic = params.get("heroic", 50) / 100.0
    if drama > 0.6:
        strength = (drama - 0.6) / 0.4
        result = chromatic_aberration(result, strength * 3)
    if heroic > 0.7:
        result = add_halation(result, (heroic - 0.7) / 0.3)
    return result


def add_letterbox(frame: np.ndarray, bar_height_ratio: float = 0.05) -> np.ndarray:
    h, w = frame.shape[:2]
    bar_h = int(h * bar_height_ratio)
    result = frame.copy()
    result[:bar_h, :] = 0
    result[h - bar_h:, :] = 0
    return result


def chromatic_aberration(frame: np.ndarray, shift_px: float = 2.0) -> np.ndarray:
    h, w = frame.shape[:2]
    shift = int(round(shift_px))
    if shift == 0:
        return frame
    b, g, r = cv2.split(frame)
    M_r = np.float32([[1, 0, -shift], [0, 1, 0]])
    M_b = np.float32([[1, 0, shift], [0, 1, 0]])
    r_shifted = cv2.warpAffine(r, M_r, (w, h))
    b_shifted = cv2.warpAffine(b, M_b, (w, h))
    return cv2.merge([b_shifted, g, r_shifted])


def add_halation(frame: np.ndarray, strength: float) -> np.ndarray:
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    _, highlights = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY)
    bloom_radius = int(15 + strength * 25)
    if bloom_radius % 2 == 0:
        bloom_radius += 1
    bloom = cv2.GaussianBlur(highlights, (bloom_radius, bloom_radius), 0)
    bloom_colored = np.zeros_like(frame, dtype=np.float32)
    bloom_norm = bloom.astype(np.float32) / 255.0
    bloom_colored[:, :, 2] = bloom_norm * 255 * 0.8
    bloom_colored[:, :, 1] = bloom_norm * 255 * 0.3
    result = frame.astype(np.float32) + bloom_colored * strength * 0.5
    return np.clip(result, 0, 255).astype(np.uint8)