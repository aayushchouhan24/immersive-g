
import './styles.css'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { EffectComposer, RenderPass, BloomEffect, EffectPass, HueSaturationEffect, BrightnessContrastEffect, VignetteEffect, ToneMappingEffect, SMAAEffect } from 'postprocessing'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

import vertexShader from './shaders/vertex.glsl'
import fragmentShader from './shaders/fragment.glsl'

import TouchTexture from './TouchTexture.js'


gsap.registerPlugin(ScrollTrigger)

class ThreeScene {
  constructor() {
    this.canvasContainer = document.querySelector('.canvasContainer')
    this.mouse = new THREE.Vector2()
    this.time = 0
    this.initScene()
    this.initCamera()
    this.initRenderer()
    this.initEffects()
    this.initLoaders()
    this.initLighting()
    this.handleResize()
    this.animate()
    this.initControls()
  }

  initScene() {
    this.scene = new THREE.Scene()
  }

  initCamera() {
    this.camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 5, 20)
    this.camera.position.set(0, 0, 15)
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(window.devicePixelRatio)
    this.renderer.shadowMap.enabled = true
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.LinearToneMapping
    this.canvasContainer.appendChild(this.renderer.domElement)
  }


  initEffects() {
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))

    const bloomEffect = new BloomEffect({ intensity: 0.13, radius: 2, blendFunction: 28, luminanceSmoothing: 0.025, luminanceThreshold: 0.9 })
    const hueSaturationEffect = new HueSaturationEffect({ hue: 0.0, saturation: 0.29, blendFunction: 23 })
    const brightnessContrastEffect = new BrightnessContrastEffect({ brightness: 0.05, contrast: 0.05 })
    const vignetteEffect = new VignetteEffect({ eskil: false, offset: 0.5, darkness: 0.5, blendFunction: 23 })
    const toneMappingEffect = new ToneMappingEffect({ mode: 6, exposure: 1, middleGrey: 0.6, whitePoint: 4, minLuminance: 0.01, blendFunction: 23, adaptationRate: 1, averageLuminance: 1 })
    const smaaEffect = new SMAAEffect({ preset: 2, edgeDetectionMode: 2, edgeDetectionThreshold: 0.05, predicationMode: 1, predicationScale: 2, predicationStrength: 0.4, predicationThreshold: 0.01, blendFunction: 23 })

    this.composer.addPass(new EffectPass(this.camera,
      // bloomEffect,
      // hueSaturationEffect,
      // brightnessContrastEffect,
      // vignetteEffect,
      // toneMappingEffect,
      // smaaEffect
    ))
  }

  initLoaders() {
    const manager = new THREE.LoadingManager()
    const lenis = new Lenis({ autoRaf: true })

    const progressElement = document.querySelector('.loading-bar-text')
    const progressCircle = document.querySelector('.progressCircle')
    const loadingWrap = document.querySelector('.loading-wrap')


    manager.onProgress = function (url, itemsLoaded, itemsTotal) {
      const progress = Math.round((itemsLoaded / itemsTotal) * 100)
      progressElement.textContent = progress + '%'
      progressCircle.style.strokeDashoffset = 251.2 * (1 - progress / 100)
    }

    manager.onLoad = () => {
      setTimeout(() => {
        loadingWrap.style.opacity = 0
        setTimeout(() => loadingWrap.remove(), 300)
        this.canvasContainer.style.display = 'block'
      }, 100)
    }

    this.textureLoader = new THREE.TextureLoader(manager)
    this.loader = new GLTFLoader(manager)
    this.draco = new DRACOLoader(manager)
    this.draco.setDecoderConfig({ type: 'js' })
    this.draco.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/')
    this.loader.setDRACOLoader(this.draco)

    this.loader.load('/model.glb', (gltf) => {

      // gltf.scene.traverse((child) => {
      //   if (child.isMesh) {
      //     const material = new THREE.ShaderMaterial({
      //       uniforms: {
      //         uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      //         uAspect: { value: window.innerWidth / window.innerHeight },
      //         uDPR: { value: window.devicePixelRatio },
      //         uTime: { value: this.time },
      //         uScroll: { value: 0 },
      //         uScrollSpeed: { value: 0.1 },
      //         uOpacity: { value: 1 },
      //         uSwitchColorTransition: { value: 0 },
      //         tMaskNoise: { value: this.textureLoader.load('/noise.png') },
      //         tFlow: { value: null },
      //         uTransition: { value: 0 },
      //         tPlaster: { value: this.textureLoader.load('/plaster.jpg') },
      //         uTextureStrength: { value: 1.0 },
      //         uGradientStrength: { value: 1.0 },
      //         uSwitchColorFastScroll: { value: 0 },
      //         tFluidFlowmap: { value: null },
      //         uFastScroll: { value: 0 },
      //         uBrightnessFactor: { value: 0.6 },
      //         uBrightnessOffset: { value: 0.4 },
      //         tBake1: { value: child.material.map },
      //         tBake2: { value: child.material.emissiveMap }
      //       },

      //       defines: {
      //         SHOW_EFFECT_FLUID: false,
      //         SHOW_EFFECT_COLORS: false,
      //         SHOW_EFFECT_LINES: false,
      //         EFFECT_AMPLITUDE: "0.57",
      //         EFFECT_SHADOW_STRENGTH: "0.3",
      //         EFFECT_FLUID_MAGNITUDE: "0.15",
      //         EFFECT_FLUID_RED_COEF: "2.",
      //         EFFECT_FLUID_GREEN_COEF: "1.",
      //         EFFECT_FLUID_BLUE_COEF: "1.5",
      //         EFFECT_LINES_SPEED: "2.",
      //         EFFECT_LINES_SCALE: "4.",
      //         EFFECT_LINES_STRENGTH: "0.",
      //         EFFECT_LINES_WAVE_LENGTH: "0.15",
      //         EFFECT_BASE_COLOR: "vec3(0.4784, 0.749, 0.7725)",
      //         EFFECT_BASE_THRESHOLD: "1.",
      //         EFFECT_HUE_SHIFT: "-0.52",
      //         EFFECT_COLOR_RANGE: "2.",
      //         CHROMATIC_FRESNEL_SHARPNESS: "35.",
      //         CHROMATIC_FRESNEL_OPACITY: "0.98",
      //         CHROMATIC_SHADOW_RANGE: "vec2(0., 0.)",
      //         CHROMATIC_SHADOW_OPACITY: "0.",
      //         SCROLL_EXTRUDE_NOISE_SIZE: "7.77",
      //         SCROLL_EXTRUDE_SPEED: "2.",
      //         SCROLL_EXTRUDE_MASK: "vec2(-1., 1.)",
      //         SCROLL_EXTRUDE_STRENGTH: "1.02"
      //       },

      //       vertexShader,
      //       fragmentShader
      //     })

      //     child.material = material
      //     child.material.needsUpdate = true


      //   }


      // })

      // this.scene.add(gltf.scene)
    })

    this.touchTexture = new TouchTexture()


    const geo = new THREE.PlaneGeometry(5, 5)
    this.material = new THREE.MeshBasicMaterial({ map: this.touchTexture })
    this.mesh = new THREE.Mesh(geo, this.material)
    this.scene.add(this.mesh)


  }

  initLighting() {
    this.scene.add(new THREE.AmbientLight("#feefef", 1.88))

    const lights = []

    lights.forEach(({ parms, position, castShadow }) => {
      const light = new THREE.PointLight(...parms)
      light.position.set(...position)
      light.castShadow = castShadow
      light.shadow.mapSize.set(1024, 1024)
      this.scene.add(light)
    })
  }

  handleResize() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(window.innerWidth, window.innerHeight)
      this.composer.setSize(window.innerWidth, window.innerHeight)
    }, false)
  }


  animate() {
    const clock = new THREE.Clock()
    const render = () => {
      requestAnimationFrame(render)
      const delta = clock.getDelta()
      this.composer.render(delta)

      this.touchTexture.update(delta)
      this.material.map = this.touchTexture.texture


      this.time += delta
      this.camera.position.y = -scrollY / 100


    }
    render()
  }

  initControls() {
    window.addEventListener("mousemove", (event) => {
      const rect = this.canvasContainer.getBoundingClientRect()
      const normalizedX = THREE.MathUtils.clamp((event.clientX - rect.x) / rect.width, 0, 1)
      const normalizedY = THREE.MathUtils.clamp((event.clientY - rect.y) / rect.height, 0, 1)
      this.mouse.x = 2 * normalizedX - 1
      this.mouse.y = 2 * -normalizedY + 1
    })

    window.addEventListener("touchmove", (event) => {
      const rect = this.canvasContainer.getBoundingClientRect()
      const normalizedX = THREE.MathUtils.clamp((event.touches[0].clientX - rect.x) / rect.width, 0, 1)
      const normalizedY = THREE.MathUtils.clamp((event.touches[0].clientY - rect.y) / rect.height, 0, 1)
      this.mouse.x = 2 * normalizedX - 1
      this.mouse.y = 2 * -normalizedY + 1
    })

    window.addEventListener("touchstart", (event) => {
      event.preventDefault()
    })

    window.addEventListener("touchend", (event) => {
      event.preventDefault()
    })

  }

}


new ThreeScene()