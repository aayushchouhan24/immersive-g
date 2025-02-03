import './styles.css'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'

import Lenis from 'lenis'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'

import vertexShader from './shaders/vertex.glsl'
import fragmentShader from './shaders/fragment.glsl'


import { TrailTexture } from './TrailTexture.js'


import GUI from 'lil-gui'


gsap.registerPlugin(ScrollTrigger)

class ThreeScene {
  constructor() {
    this.lenis = new Lenis({ autoRaf: true })

    this.scene = new THREE.Scene()

    this.manager = this.setUpLoadingManager()

    this.canvasContainer = document.querySelector('.canvasContainer')
    this.width = this.canvasContainer.offsetWidth
    this.height = this.canvasContainer.offsetHeight

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    this.renderer.setSize(this.width, this.height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    this.canvasContainer.appendChild(this.renderer.domElement)

    this.camera = new THREE.PerspectiveCamera(70, this.width / this.height, 0.01, 1000)
    this.camera.position.set(0, 0, 5)

    this.textureLoader = new THREE.TextureLoader(this.manager)

    this.loader = new GLTFLoader(this.manager)
    this.draco = new DRACOLoader(this.manager)
    this.draco.setDecoderConfig({ type: 'js' })
    this.draco.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/')
    this.loader.setDRACOLoader(this.draco)

    this.time = 0

    this.trailTexture = new TrailTexture({
      size: 512,
      maxAge: 2000,
      radius: 0.2,
      intensity: 0.1,
      interpolate: 5,
      smoothing: 0,
      minForce: 0.1,
    })
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.pointerPosition = new THREE.Vector2()


    this.mouseEvents()
    this.addObjects()
    this.resize()
    this.render()
    this.handleResize()
    this.handleResize()
  }

  mouseEvents() {

    this.fboScene = new THREE.Scene()
    this.fboCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    this.fboMaterial = new THREE.MeshBasicMaterial()
    this.fboMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fboMaterial)
    this.fboScene.add(this.fboMesh)

    window.addEventListener('pointermove', (e) => {
      this.pointer.x = (e.clientX / this.width) * 2 - 1
      this.pointer.y = -(e.clientY / this.height) * 2 + 1

      this.raycaster.setFromCamera(this.pointer, this.fboCamera)
      const intersects = this.raycaster.intersectObject(this.fboMesh)

      if (intersects.length > 0) {
        const uv = intersects[0].uv
        this.trailTexture.addTouch(uv)
      }
    })

  }

  setUpLoadingManager() {
    const manager = new THREE.LoadingManager()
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
        this.canvasContainer.classList.remove('hidden')
      }, 100)
    }

    return manager
  }

  addObjects() {

    this.tFlow = {
      value: null
    }

    this.loader.load('/model.glb', (gltf) => {

      this.model = gltf.scene

      gltf.scene.traverse((child) => {
        if (child.isMesh) {
          const material = new THREE.ShaderMaterial({
            uniforms: {
              opacity: { value: 1 },
              darkMode: { value: 0 },
              touchTexture: this.tFlow,
              plaster: { value: this.textureLoader.load('/plaster.jpg') },
              plasterStrength: { value: .5 },
              contrast: { value: 0.6 },
              brightness: { value: 0.4 },
              map: { value: child.material.map },
              emissive: { value: child.material.emissiveMap }
            },
            vertexShader,
            fragmentShader
          })

          child.material = material
          child.material.needsUpdate = true
        }


      })

      this.scene.add(gltf.scene)
    })
  }

  resize() {
    this.width = this.canvasContainer.offsetWidth
    this.height = this.canvasContainer.offsetHeight
    this.renderer.setSize(this.width, this.height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.camera.aspect = this.width / this.height
    this.camera.updateProjectionMatrix()
  }

  handleResize() {
    window.addEventListener('resize', () => {
      this.resize()
    }, false)
  }

  handleSroll() {
    document.addEventListener('wheel', (e) => {
      console.log(scrollY)
    })
  }

  render() {
    const clock = new THREE.Clock()
    const render = () => {
      requestAnimationFrame(render)
      const delta = clock.getDelta()
      this.time += delta

      this.trailTexture.update(delta)
      this.tFlow.value = this.trailTexture.texture

      this.renderer.render(this.scene, this.camera)

    }
    render()
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new ThreeScene()
})