// Только то из three.js, что нужно приглашениям. Сборка: npm run build:three
export {
  Scene, PerspectiveCamera, OrthographicCamera, WebGLRenderer, WebGLRenderTarget, Group, Object3D, Fog,
  BufferGeometry, BufferAttribute, Float32BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute,
  PlaneGeometry, SphereGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, CircleGeometry, ConeGeometry,
  RingGeometry, LatheGeometry, ExtrudeGeometry, ShapeGeometry, TubeGeometry, IcosahedronGeometry,
  Shape, Path, CatmullRomCurve3, QuadraticBezierCurve3, CubicBezierCurve3,
  ShaderMaterial, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, MeshLambertMaterial,
  PointsMaterial, SpriteMaterial, LineBasicMaterial, ShadowMaterial,
  Points, Mesh, InstancedMesh, Sprite, Line, LineSegments,
  AmbientLight, HemisphereLight, DirectionalLight, PointLight, SpotLight, PMREMGenerator,
  Color, Vector2, Vector3, Vector4, Matrix4, Quaternion, Euler, MathUtils, Box3,
  Texture, CanvasTexture, DataTexture, TextureLoader,
  DoubleSide, FrontSide, BackSide, AdditiveBlending, NormalBlending, MultiplyBlending,
  LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping, MirroredRepeatWrapping,
  SRGBColorSpace, NoColorSpace, RGBAFormat, UnsignedByteType,
  NeutralToneMapping, ACESFilmicToneMapping, AgXToneMapping, NoToneMapping, PCFShadowMap, PCFSoftShadowMap,
} from "three"
export { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"
export { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"
export { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
