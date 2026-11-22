//@ts-check

import { _Math_Utils } from "./_Utils.js"

/** @typedef {import("@minecraft/server").Vector3} Vector3 */
/** @typedef {import("@minecraft/server").Vector2} Vector2 */
/** @typedef {import("@minecraft/server").VectorXZ} VectorXZ */
/** @typedef {Readonly<Vector3>} ReadonlyVector3 */
/** @typedef {Readonly<Vector2>} ReadonlyVector2 */
/** @typedef {Readonly<VectorXZ>} ReadonlyVectorXZ */

const warnPrefix = 'HKlibs.Math.Vector3.'

const _Vector3 = class {

  /** @readonly @type {ReadonlyVector3} */
  static NEGATIVE_ONE = Object.freeze({ x: -1, y: -1, z: -1 })
  /** @readonly @type {ReadonlyVector3} */
  static ZERO = Object.freeze({ x: 0, y: 0, z: 0 })
  /** @readonly @type {ReadonlyVector3} */
  static ONE = Object.freeze({ x: 1, y: 1, z: 1 })
  /** @readonly @type {ReadonlyVector3} */
  static WEST = Object.freeze({ x: -1, y: 0, z: 0 })
  /** @readonly @type {ReadonlyVector3} */
  static EAST = Object.freeze({ x: 1, y: 0, z: 0 })
  /** @readonly @type {ReadonlyVector3} */
  static NORTH = Object.freeze({ x: 0, y: 0, z: 1 })
  /** @readonly @type {ReadonlyVector3} */
  static SOUTH = Object.freeze({ x: 0, y: 0, z: -1 })
  /** @readonly @type {ReadonlyVector3} */
  static UP = Object.freeze({ x: 0, y: 1, z: 0 })
  /** @readonly @type {ReadonlyVector3} */
  static DOWN = Object.freeze({ x: 0, y: -1, z: 0 })
  /** @readonly @type {ReadonlyVector3} */
  static LEFT = Object.freeze({ x: -1, y: 0, z: 0 })
  /** @readonly @type {ReadonlyVector3} */
  static RIGHT = Object.freeze({ x: 1, y: 0, z: 0 })
  /** @readonly @type {ReadonlyVector3} */
  static FORWARD = Object.freeze({ x: 0, y: 0, z: 1 })
  /** @readonly @type {ReadonlyVector3} */
  static BACK = Object.freeze({ x: 0, y: 0, z: -1 })
  /** @readonly @type {ReadonlyVector3} */
  static #_Infinity = Object.freeze({ x: Infinity, y: Infinity, z: Infinity })

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @returns {Vector3}
   */
  static create(x, y, z) {
    return { x, y, z }
  }

  /**
   * @param {ReadonlyVector2} v
   * @param {number} [z=0]
   * @returns {Vector3}
   */
  static fromVector2(v, z = 0) {
    return { x: v.x, y: v.y, z }
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @param {number} [y=0]
   * @returns {Vector3}
   */
  static fromVectorXZ(v, y = 0) {
    return { x: v.x, y, z: v.z }
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {Vector2}
   */
  static convertToVector2(v) {
    return { x: v.x, y: v.y }
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {VectorXZ}
   */
  static convertToVectorXZ(v) {
    return { x: v.x, z: v.z }
  }

  /**
   * @param {ReadonlyVector3} v1
   * @param {ReadonlyVector3} v2
   * @returns {boolean}
   */
  static equals(v1, v2) {
    return v1.x === v2.x && v1.y === v2.y && v1.z === v2.z
  }

  /**
   * @param {ReadonlyVector3} v
   * @param {{decimals?: number, delimiter?: string}} [options]
   * @returns {string}
   */
  static toString(v, options) {
    const decimals = options?.decimals ?? 2
    const str = [v.x.toFixed(decimals), v.y.toFixed(decimals), v.z.toFixed(decimals)]
    return str.join(options?.delimiter ?? ", ")
  }

  // === calculation ===

  /**
   * @param {ReadonlyVector3} v1
   * @param {ReadonlyVector3} v2
   * @returns {Vector3}
   */
  static add(v1, v2) {
    return { x: v1.x + v2.x, y: v1.y + v2.y, z: v1.z + v2.z }
  }

  /**
   * @param {ReadonlyVector3} v1
   * @param {ReadonlyVector3} v2
   * @returns {Vector3}
   */
  static sub(v1, v2) {
    return { x: v1.x - v2.x, y: v1.y - v2.y, z: v1.z - v2.z }
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {Vector3}
   */
  static inverse(v) {
    return { x: -v.x, y: -v.y, z: -v.z }
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {Vector3}
   */
  static normalize(v) {
    const length = this.length(v)
    if (length === 0) {
      console.warn(warnPrefix + 'normalize: zero length vector - returning zero vector')
      return { ...this.ZERO }
    }
    const inv = 1 / length
    return { x: v.x * inv, y: v.y * inv, z: v.z * inv }
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {number}
   */
  static lengthSquared(v) {
    return v.x ** 2 + v.y ** 2 + v.z ** 2
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {number}
   */
  static length(v) {
    return Math.sqrt(this.lengthSquared(v))
  }

  /**
   * @param {ReadonlyVector3} v1
   * @param {ReadonlyVector3} v2
   * @returns {number}
   */
  static distanceSquared(v1, v2) {
    return this.lengthSquared(this.sub(v1, v2))
  }

  /**
   * @param {ReadonlyVector3} v1
   * @param {ReadonlyVector3} v2
   * @returns {number}
   */
  static distance(v1, v2) {
    return this.length(this.sub(v1, v2))
  }

  /**
   * @param {ReadonlyVector3} v1
   * @param {ReadonlyVector3} v2
   * @returns {number} radian
   */
  static angle(v1, v2) {
    const denominator = Math.sqrt(this.lengthSquared(v1) * this.lengthSquared(v2))
    if (denominator === 0) {
      console.warn(warnPrefix + "angle: zero length vectors - returning infinity")
      return Infinity
    }
    return Math.acos(_Math_Utils.clamp(this.dot(v1, v2) / denominator, -1, 1))
  }

  /**
   * @param {ReadonlyVector3} v
   * @param {number} rad
   * @returns {Vector3}
   */
  static rotateX(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad)
    return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c }
  }

  /**
   * @param {ReadonlyVector3} v
   * @param {number} rad
   * @returns {Vector3}
   */
  static rotateY(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad)
    return { x: v.x * c + v.z * s, y: v.y, z: -v.x * s + v.z * c }
  }

  /**
   * @param {ReadonlyVector3} v
   * @param {number} rad
   * @returns {Vector3}
   */
  static rotateZ(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad)
    return { x: v.x * c - v.y * s, y: v.x * s + v.y * c, z: v.z }
  }

  /**
   * @param {ReadonlyVector3} v1
   * @param {ReadonlyVector3} v2
   * @returns {number}
   */
  static dot(v1, v2) {
    return v1.x * v2.x + v1.y * v2.y + v1.z * v2.z
  }

  /**
   * @param {ReadonlyVector3} v1
   * @param {ReadonlyVector3} v2
   * @returns {Vector3}
   */
  static cross(v1, v2) {
    return { x: v1.y * v2.z - v1.z * v2.y, y: v1.z * v2.x - v1.x * v2.z, z: v1.x * v2.y - v1.y * v2.x }
  }

  /**
   * @param {ReadonlyVector3} v1
   * @param {ReadonlyVector3} v2
   * @param {number} t
   * @returns {Vector3}
   */
  static lerp(v1, v2, t) {
    return {
      x: _Math_Utils.lerp(v1.x, v2.x, t),
      y: _Math_Utils.lerp(v1.y, v2.y, t),
      z: _Math_Utils.lerp(v1.z, v2.z, t)
    }
  }

  /**
   * @param {ReadonlyVector3} v
   * @param {ReadonlyVector3} min
   * @param {ReadonlyVector3} max
   * @returns {Vector3}
   */
  static clamp(v, min, max) {
    return {
      x: _Math_Utils.clamp(v.x, min.x, max.x),
      y: _Math_Utils.clamp(v.y, min.y, max.y),
      z: _Math_Utils.clamp(v.z, min.z, max.z)
    }
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {Vector3}
   */
  static abs(v) {
    return { x: Math.abs(v.x), y: Math.abs(v.y), z: Math.abs(v.z) }
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {Vector3}
   */
  static floor(v) {
    return { x: Math.floor(v.x), y: Math.floor(v.y), z: Math.floor(v.z) }
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {Vector3}
   */
  static ceil(v) {
    return { x: Math.ceil(v.x), y: Math.ceil(v.y), z: Math.ceil(v.z) }
  }

  /**
   * @param {ReadonlyVector3} v
   * @returns {Vector3}
   */
  static round(v) {
    return { x: Math.round(v.x), y: Math.round(v.y), z: Math.round(v.z) }
  }

  // === scalar ===

  /**
   * @param {ReadonlyVector3} v
   * @param {number} s
   * @returns {Vector3}
   */
  static addScalar(v, s) {
    return { x: v.x + s, y: v.y + s, z: v.z + s }
  }

  /**
   * @param {ReadonlyVector3} v
   * @param {number} s
   * @returns {Vector3}
   */
  static subScalar(v, s) {
    return { x: v.x - s, y: v.y - s, z: v.z - s }
  }

  /**
   * @param {ReadonlyVector3} v
   * @param {number} s
   * @returns {Vector3}
   */
  static multiplyScalar(v, s) {
    return { x: v.x * s, y: v.y * s, z: v.z * s }
  }

  /**
   * @param {ReadonlyVector3} v
   * @param {number} s
   * @returns {Vector3}
   */
  static divideScalar(v, s) {
    if (s === 0) {
      console.warn(warnPrefix + 'divideScalar: division by zero - returning infinite components')
      return { ...this.#_Infinity }
    }
    const inv = 1 / s
    return { x: v.x * inv, y: v.y * inv, z: v.z * inv }
  }

}
export const vec3utils = _Vector3
