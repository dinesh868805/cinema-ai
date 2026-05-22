import numpy as np
import cv2


def build_lut(drama: float) -> np.ndarray:
    x = np.arange(256, dtype=np.float32)
    steepness = 1.0 + drama * 6.0
    midpoint = 128.0
    sigmoid = 1.0 / (1.0 + np.exp(-steepness * (x - midpoint) / 128.0))
    sig_min = sigmoid[0]
    sig_max = sigmoid[255]
    sigmoid = (sigmoid - sig_min) / (sig_max - sig_min)
    shadow_lift = drama * 10.0
    lut = sigmoid * (255.0 - shadow_lift) + shadow_lift
    identity = x
    lut = (1.0 - drama * 0.85) * identity + (drama * 0.85) * lut
    return np.clip(lut, 0, 255).astype(np.uint8)


def apply_cinematic_lut(frame: np.ndarray, lut: np.ndarray) -> np.ndarray:
    return cv2.LUT(frame, lut)


def teal_orange_lut():
    x = np.arange(256, dtype=np.float32)
    b_lut = np.where(x < 128, x * 1.15, x * 0.9).clip(0, 255).astype(np.uint8)
    g_lut = np.clip(x * 1.02, 0, 255).astype(np.uint8)
    r_lut = np.where(x < 128, x * 0.88, x * 1.1).clip(0, 255).astype(np.uint8)
    return b_lut, g_lut, r_lut


def apply_teal_orange(frame: np.ndarray, strength: float) -> np.ndarray:
    b_lut, g_lut, r_lut = teal_orange_lut()
    b, g, r = cv2.split(frame)
    b_graded = cv2.LUT(b, b_lut)
    g_graded = cv2.LUT(g, g_lut)
    r_graded = cv2.LUT(r, r_lut)
    graded = cv2.merge([b_graded, g_graded, r_graded])
    return cv2.addWeighted(frame, 1.0 - strength, graded, strength, 0)