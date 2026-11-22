//@ts-check

import { _Math_Utils } from "./_Utils.js"

/** @typedef {import("@minecraft/server").VectorXZ} VectorXZ */
/** @typedef {Readonly<VectorXZ>} ReadonlyVectorXZ */

const warnPrefix = 'HKlibs.Math.VectorXZ.'

const _VectorXZ = class {

  /** @readonly @type {ReadonlyVectorXZ} */
  static NEGATIVE_ONE = Object.freeze({ x: -1, z: -1 })
  /** @readonly @type {ReadonlyVectorXZ} */
  static ZERO = Object.freeze({ x: 0, z: 0 })
  /** @readonly @type {ReadonlyVectorXZ} */
  static ONE = Object.freeze({ x: 1, z: 1 })
  /** @readonly @type {ReadonlyVectorXZ} */
  static #_Infinity = Object.freeze({ x: Infinity, z: Infinity })

  /**
   * @param {number} x
   * @param {number} z
   * @returns {VectorXZ}
   */
  static create(x, z) {
    return { x, z }
  }

  /**
   * @param {ReadonlyVectorXZ} v1 
   * @param {ReadonlyVectorXZ} v2 
   * @returns {boolean}
   */
  static equals(v1, v2) {
    return v1.x === v2.x && v1.z === v2.z
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @param {{decimals?: number, delimiter?: string}} [options]
   * @returns {string}
   */
  static toString(v, options) {
    const decimals = options?.decimals ?? 2
    const str = [v.x.toFixed(decimals), v.z.toFixed(decimals)]
    return str.join(options?.delimiter ?? ", ")
  }

  // === calculation ===

  /**
   * @param {ReadonlyVectorXZ} v1 
   * @param {ReadonlyVectorXZ} v2 
   * @returns {VectorXZ}
   */
  static add(v1, v2) {
    return { x: v1.x + v2.x, z: v1.z + v2.z }
  }

  /**
   * @param {ReadonlyVectorXZ} v1 
   * @param {ReadonlyVectorXZ} v2 
   * @returns {VectorXZ}
   */
  static sub(v1, v2) {
    return { x: v1.x - v2.x, z: v1.z - v2.z }
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @returns {VectorXZ}
   */
  static inverse(v) {
    return { x: -v.x, z: -v.z }
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @returns {VectorXZ}
   */
  static normalize(v) {
    const length = this.length(v)
    if (length === 0) {
      console.warn(warnPrefix + 'normalize: zero length vector - returning zero vector')
      return { ...this.ZERO }
    }
    const inv = 1 / length
    return { x: v.x * inv, z: v.z * inv }
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @returns {number}
   */
  static lengthSquared(v) {
    return v.x ** 2 + v.z ** 2
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @returns {number}
   */
  static length(v) {
    return Math.sqrt(this.lengthSquared(v))
  }

  /**
   * @param {ReadonlyVectorXZ} v1 
   * @param {ReadonlyVectorXZ} v2 
   * @returns {number}
   */
  static distanceSquared(v1, v2) {
    return this.lengthSquared(this.sub(v1, v2))
  }

  /**
   * @param {ReadonlyVectorXZ} v1 
   * @param {ReadonlyVectorXZ} v2 
   * @returns {number}
   */
  static distance(v1, v2) {
    return this.length(this.sub(v1, v2))
  }

  /**
   * @param {ReadonlyVectorXZ} v1 
   * @param {ReadonlyVectorXZ} v2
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
   * @param {ReadonlyVectorXZ} v
   * @param {number} rad
   * @returns {VectorXZ}
   */
  static rotate(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad)
    return { x: v.x * c + v.z * s, z: -v.x * s + v.z * c }
  }

  /**
   * @param {ReadonlyVectorXZ} v1 
   * @param {ReadonlyVectorXZ} v2 
   * @returns {number}
   */
  static dot(v1, v2) {
    return v1.x * v2.x + v1.z * v2.z
  }

  /**
   * @param {ReadonlyVectorXZ} v1
   * @param {ReadonlyVectorXZ} v2
   * @param {number} t
   * @returns {VectorXZ}
   */
  static lerp(v1, v2, t) {
    return {
      x: _Math_Utils.lerp(v1.x, v2.x, t),
      z: _Math_Utils.lerp(v1.z, v2.z, t)
    }
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @param {ReadonlyVectorXZ} min
   * @param {ReadonlyVectorXZ} max
   * @returns {VectorXZ}
   */
  static clamp(v, min, max) {
    return {
      x: _Math_Utils.clamp(v.x, min.x, max.x),
      z: _Math_Utils.clamp(v.z, min.z, max.z)
    }
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @returns {VectorXZ}
   */
  static abs(v) {
    return { x: Math.abs(v.x), z: Math.abs(v.z) }
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @returns {VectorXZ}
   */
  static floor(v) {
    return { x: Math.floor(v.x), z: Math.floor(v.z) }
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @returns {VectorXZ}
   */
  static ceil(v) {
    return { x: Math.ceil(v.x), z: Math.ceil(v.z) }
  }

  /**
   * @param {ReadonlyVectorXZ} v
   * @returns {VectorXZ}
   */
  static round(v) {
    return { x: Math.round(v.x), z: Math.round(v.z) }
  }

  // === scalar ===

  /**
   * @param {ReadonlyVectorXZ} v 
   * @param {number} s 
   * @returns {VectorXZ}
   */
  static addScalar(v, s) {
    return { x: v.x + s, z: v.z + s }
  }

  /**
   * @param {ReadonlyVectorXZ} v 
   * @param {number} s 
   * @returns {VectorXZ}
   */
  static subScalar(v, s) {
    return { x: v.x - s, z: v.z - s }
  }

  /**
   * @param {ReadonlyVectorXZ} v 
   * @param {number} s 
   * @returns {VectorXZ}
   */
  static multiplyScalar(v, s) {
    return { x: v.x * s, z: v.z * s }
  }

  /**
   * @param {ReadonlyVectorXZ} v 
   * @param {number} s 
   * @returns {VectorXZ}
   */
  static divideScalar(v, s) {
    if (s === 0) {
      console.warn(warnPrefix + 'divideScalar: division by zero - returning infinite components')
      return { ...this.#_Infinity }
    }
    const inv = 1 / s
    return { x: v.x * inv, z: v.z * inv }
  }

}
export const vecXZutils = _VectorXZ
