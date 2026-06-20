// Manejo del formulario: envío real vía Formspree (sin recargar la página)
  document.getElementById('contact-form').addEventListener('submit', function(e){
    e.preventDefault();
    const form = this;
    const status = document.getElementById('form-status');
    const submitBtn = form.querySelector('.submit-btn');

    // Aviso si todavía no se configuró el endpoint real de Formspree
    if (form.action.includes('TU_ENDPOINT_AQUI')){
      status.textContent = '⚠ Falta configurar el endpoint de Formspree (ver comentario en el HTML).';
      status.className = 'err';
      return;
    }

    status.textContent = 'Enviando...';
    status.className = '';
    submitBtn.disabled = true;

    fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { 'Accept': 'application/json' }
    })
    .then(response => {
      if (response.ok){
        status.textContent = '✓ Solicitud enviada. Te contactaremos pronto.';
        status.className = 'ok';
        form.reset();
      } else {
        status.textContent = '⚠ No se pudo enviar. Intenta de nuevo o escribe a infoquimicosqf@gmail.com';
        status.className = 'err';
      }
    })
    .catch(() => {
      status.textContent = '⚠ Error de conexión. Intenta de nuevo o escribe a infoquimicosqf@gmail.com';
      status.className = 'err';
    })
    .finally(() => {
      submitBtn.disabled = false;
    });
  });

  // ===== VISOR 3D DE ENVASES =====
  (function initViewer3D(){
    const container = document.getElementById('viewer-3d-container');
    const canvas = document.getElementById('viewer-3d-canvas');
    const select = document.getElementById('viewer-product-select');
    const hint = container ? container.querySelector('.viewer-hint') : null;
    if (!container || !canvas || !select || typeof THREE === 'undefined') return;

    // ===== CATÁLOGO DE PRODUCTOS (datos reales de fichas técnicas e imprenta) =====
    // Cada entrada genera su propia etiqueta dibujada en canvas (layout propio,
    // usando los datos objetivos: marca, % dilución, temperaturas, contenido, colores corporativos).
    const PRODUCTS = {
      'qf-lpu30': {
        type: 'jug', brand: 'qf',
        title: 'ANTICONGELANTE LPU 30%', sub: 'Listo para usar',
        liquidColor: 0x3DAE2B, labelBg: '#0D0F0D', accent: '#3DAE2B',
        tempLeft: '-15°C', tempRight: '103°C', content: '1 L'
      },
      'qf-frenos': {
        type: 'bottle', brand: 'qf',
        title: 'LÍQUIDO DE FRENOS', sub: 'QF LF-3 · DOT-3',
        liquidColor: 0xD9B85C, labelBg: '#1A1C16', accent: '#6B3FA0',
        tempLeft: '205°C', tempRight: 'Ref.', content: '900 mL'
      },
      'wmax-1l': {
        type: 'jug', brand: 'wmax',
        title: 'ANTICONGELANTE', sub: 'REFRIGERANTE',
        liquidColor: 0xE14F5A, labelBg: '#1D1D1B', accent: '#FFD618',
        diluted: 'DILUIDO AL 30%', tempLeft: '-15°C', tempRight: '128°C', content: '1 L', dropColor: '#E14F5A'
      },
      'wmax-378l': {
        type: 'jug', brand: 'wmax',
        title: 'ANTICONGELANTE', sub: 'REFRIGERANTE',
        liquidColor: 0x3DAE2B, labelBg: '#1D1D1B', accent: '#FFD618',
        diluted: 'DILUIDO AL 30%', tempLeft: '-15°C', tempRight: '128°C', content: '3.78 L', dropColor: '#3DAE2B'
      },
      'wmax-20l': {
        type: 'jug', brand: 'wmax',
        title: 'ANTICONGELANTE', sub: 'REFRIGERANTE',
        liquidColor: 0xE14F5A, labelBg: '#1D1D1B', accent: '#FFD618',
        diluted: 'DILUIDO AL 30%', tempLeft: '-15°C', tempRight: '128°C', content: '20 L', dropColor: '#E14F5A'
      },
      'wurth-1l': {
        type: 'jug', brand: 'wurth',
        title: 'ANTICONGELANTE', sub: 'REFRIGERANTE',
        liquidColor: 0x3DAE2B, labelBg: '#FFFFFF', accent: '#E7343B',
        diluted: 'DILUIDO AL 30%', tempLeft: '-15°C', tempRight: '128°C', content: '1 L', dropColor: '#3DAE2B'
      },
      'wurth-378l': {
        type: 'jug', brand: 'wurth',
        title: 'ANTICONGELANTE', sub: 'REFRIGERANTE',
        liquidColor: 0xE14F5A, labelBg: '#FFFFFF', accent: '#E7343B',
        diluted: 'DILUIDO AL 35%', tempLeft: '-18°C', tempRight: '130°C', content: '3.78 L', dropColor: '#E14F5A'
      },
      'wurth-20l': {
        type: 'jug', brand: 'wurth',
        title: 'ANTICONGELANTE', sub: 'REFRIGERANTE',
        liquidColor: 0xE14F5A, labelBg: '#FFFFFF', accent: '#E7343B',
        diluted: 'DILUIDO AL 80%', tempLeft: '-47°C', tempRight: '140°C', content: '20 L', dropColor: '#E14F5A'
      },
      'wurth-50l': {
        type: 'jug', brand: 'wurth',
        title: 'ANTICONGELANTE', sub: 'REFRIGERANTE',
        liquidColor: 0xE14F5A, labelBg: '#FFFFFF', accent: '#E7343B',
        diluted: 'DILUIDO AL 50%', tempLeft: '-37°C', tempRight: '135°C', content: '50 L', dropColor: '#E14F5A'
      }
    };

    let scene, camera, renderer, group, liquidMesh;
    let rotY = 0.5, rotX = -0.1;
    let targetRotY = 0.5;
    let autoRotate = true;
    let isDragging = false;
    let lastX = 0, lastY = 0;

    // ----- Generador de etiqueta: dibuja en <canvas> y devuelve una THREE.Texture -----
    function makeLabelTexture(p){
      const W = 512, H = 640;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');

      // Fondo
      ctx.fillStyle = p.labelBg;
      ctx.fillRect(0, 0, W, H);

      const isLight = p.labelBg === '#FFFFFF';
      const textColor = isLight ? '#1D1D1B' : '#F5F5F0';

      // Franja superior de marca
      ctx.fillStyle = p.accent;
      ctx.fillRect(0, 0, W, 14);

      // Marca / fabricante
      ctx.fillStyle = textColor;
      ctx.font = '700 30px Arial';
      ctx.textAlign = 'center';
      let brandLabel = 'QUÍMICOS QF';
      if (p.brand === 'wmax') brandLabel = 'W-MAX';
      if (p.brand === 'wurth') brandLabel = 'WÜRTH';
      ctx.fillText(brandLabel, W/2, 70);

      if (p.brand !== 'qf'){
        ctx.font = '500 16px Arial';
        ctx.fillStyle = isLight ? '#6b6b6b' : '#A7AC9C';
        ctx.fillText('Fabricado por Químicos QF', W/2, 96);
      }

      // Franja con nombre de producto
      ctx.fillStyle = p.accent;
      ctx.fillRect(40, 130, W - 80, 64);
      ctx.fillStyle = (p.brand === 'wmax') ? '#1D1D1B' : '#FFFFFF';
      ctx.font = '800 30px Arial';
      ctx.fillText(p.title, W/2, 162);
      ctx.font = '600 18px Arial';
      ctx.fillText(p.sub, W/2, 186);

      // Dilución (si aplica)
      let y = 240;
      if (p.diluted){
        ctx.fillStyle = textColor;
        ctx.font = '700 22px Arial';
        ctx.fillText(p.diluted, W/2, y);
        y += 40;
      }

      // Barra de temperatura
      const barW = W - 140, barX = 70;
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, '#3DAE2B');
      grad.addColorStop(0.5, '#FFD618');
      grad.addColorStop(1, '#E14F5A');
      ctx.fillStyle = grad;
      ctx.fillRect(barX, y, barW, 22);
      ctx.fillStyle = textColor;
      ctx.font = '700 18px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(p.tempLeft, barX, y - 8);
      ctx.textAlign = 'right';
      ctx.fillText(p.tempRight, barX + barW, y - 8);
      ctx.textAlign = 'center';
      y += 70;

      // Gota de color (indicador visual del lote, como en las fichas reales)
      if (p.dropColor){
        ctx.beginPath();
        ctx.fillStyle = p.dropColor;
        ctx.moveTo(70, y);
        ctx.bezierCurveTo(70, y + 26, 50, y + 40, 50, y + 56);
        ctx.arc(50, y + 56, 20, Math.PI, Math.PI * 3, false);
        ctx.bezierCurveTo(50, y + 40, 70, y + 26, 70, y);
        ctx.fill();
      }

      // Contenido neto, grande, abajo
      ctx.fillStyle = textColor;
      ctx.font = '800 52px Arial';
      ctx.fillText(p.content, W/2, H - 90);
      ctx.font = '500 16px Arial';
      ctx.fillText('CONTENIDO NETO', W/2, H - 130);

      // Franja inferior
      ctx.fillStyle = p.accent;
      ctx.fillRect(0, H - 36, W, 36);
      ctx.fillStyle = (p.brand === 'wmax') ? '#1D1D1B' : '#FFFFFF';
      ctx.font = '700 14px Arial';
      ctx.fillText('USO PROFESIONAL ÚNICAMENTE', W/2, H - 13);

      const texture = new THREE.CanvasTexture(c);
      texture.needsUpdate = true;
      return texture;
    }

    // ----- Garrafón de anticongelante: cuerpo achatado/cuadrado + asa integrada (hueco) -----
    function buildJug(p){
      const g = new THREE.Group();
      const liquidColor = p.liquidColor;

      const plasticMat = new THREE.MeshPhongMaterial({
        color: 0xffffff, transparent: true, opacity: 0.22,
        shininess: 95, specular: 0xffffff
      });
      const capMat = new THREE.MeshPhongMaterial({ color: 0xF5F5F0, shininess: 50 });

      // Cuerpo principal: caja con esquinas redondeadas (RoundedBox manual vía BoxGeometry escalado)
      const bodyGeo = new THREE.BoxGeometry(1.7, 1.85, 1.15, 4, 6, 4);
      // Redondeamos empujando vértices hacia una forma más orgánica
      const posAttr = bodyGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++){
        let x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
        const fx = x / 0.85, fz = z / 0.575;
        const r = Math.sqrt(fx*fx + fz*fz);
        if (r > 0.001){
          const blend = 0.22;
          const nx = x * (1 - blend) + (x / r) * 0.85 * blend;
          const nz = z * (1 - blend) + (z / r) * 0.575 * blend;
          posAttr.setX(i, nx);
          posAttr.setZ(i, nz);
        }
      }
      bodyGeo.computeVertexNormals();
      const body = new THREE.Mesh(bodyGeo, plasticMat);
      body.position.y = -0.1;
      g.add(body);

      // Líquido interior (ligeramente más chico que el cuerpo)
      const liquidGeo = new THREE.BoxGeometry(1.5, 1.55, 0.95, 2, 2, 2);
      const liquidMat = new THREE.MeshPhongMaterial({
        color: liquidColor, transparent: true, opacity: 0.88, shininess: 60
      });
      liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
      liquidMesh.position.y = -0.18;
      g.add(liquidMesh);

      // Hombro superior, achatado, donde nace el cuello descentrado
      const shoulderGeo = new THREE.CylinderGeometry(0.7, 0.85, 0.22, 4, 1);
      shoulderGeo.scale(1.05, 1, 0.72);
      const shoulder = new THREE.Mesh(shoulderGeo, plasticMat);
      shoulder.rotation.y = Math.PI / 4;
      shoulder.position.y = 0.93;
      g.add(shoulder);

      // Cuello (descentrado hacia atrás, como en envases reales de anticongelante)
      const neckGeo = new THREE.CylinderGeometry(0.27, 0.32, 0.4, 20);
      const neck = new THREE.Mesh(neckGeo, plasticMat);
      neck.position.set(0, 1.18, -0.18);
      g.add(neck);

      // Tapa
      const capGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.16, 20);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(0, 1.42, -0.18);
      g.add(cap);

      // Asa integrada: un hueco rectangular en la parte superior delantera
      // Lo logramos con un toro aplanado (forma de óvalo/rectángulo redondeado)
      const handleShape = new THREE.Shape();
      handleShape.moveTo(-0.32, 0);
      handleShape.lineTo(0.32, 0);
      handleShape.lineTo(0.32, 0.4);
      handleShape.quadraticCurveTo(0.32, 0.5, 0.22, 0.5);
      handleShape.lineTo(-0.22, 0.5);
      handleShape.quadraticCurveTo(-0.32, 0.5, -0.32, 0.4);
      handleShape.lineTo(-0.32, 0);
      const holePath = new THREE.Path();
      holePath.moveTo(-0.16, 0.08);
      holePath.lineTo(0.16, 0.08);
      holePath.lineTo(0.16, 0.34);
      holePath.quadraticCurveTo(0.16, 0.4, 0.08, 0.4);
      holePath.lineTo(-0.08, 0.4);
      holePath.quadraticCurveTo(-0.16, 0.4, -0.16, 0.34);
      holePath.lineTo(-0.16, 0.08);
      handleShape.holes.push(holePath);
      const handleGeo = new THREE.ExtrudeGeometry(handleShape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
      const handle = new THREE.Mesh(handleGeo, plasticMat);
      handle.position.set(0, 0.62, -0.21);
      g.add(handle);

      // Etiqueta frontal (rectangular, como en el envase real) con textura generada
      const labelTexture = makeLabelTexture(p);
      const labelGeo = new THREE.PlaneGeometry(1.45, 1.6);
      const labelMat = new THREE.MeshPhongMaterial({ map: labelTexture, shininess: 5 });
      const label = new THREE.Mesh(labelGeo, labelMat);
      label.position.set(0, -0.1, 0.582);
      g.add(label);

      return g;
    }

    // ----- Botella de líquido de frenos: cilindro recto + cuello con escalón + tapa acanalada -----
    function buildBottle(p){
      const g = new THREE.Group();
      const liquidColor = p.liquidColor;

      const plasticMat = new THREE.MeshPhongMaterial({
        color: 0xF5F5F0, transparent: true, opacity: 0.5,
        shininess: 70, specular: 0xffffff
      });
      const capMat = new THREE.MeshPhongMaterial({ color: 0x141414, shininess: 25 });

      // Cuerpo cilíndrico recto
      const bodyGeo = new THREE.CylinderGeometry(0.78, 0.82, 2.1, 28);
      const body = new THREE.Mesh(bodyGeo, plasticMat);
      g.add(body);

      // Líquido interior
      const liquidGeo = new THREE.CylinderGeometry(0.68, 0.7, 1.75, 28);
      const liquidMat = new THREE.MeshPhongMaterial({
        color: liquidColor, transparent: true, opacity: 0.9, shininess: 55
      });
      liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
      liquidMesh.position.y = -0.12;
      g.add(liquidMesh);

      // Hombro: escalón pronunciado hacia el cuello (forma característica del envase real)
      const shoulderGeo = new THREE.CylinderGeometry(0.34, 0.76, 0.42, 28);
      const shoulder = new THREE.Mesh(shoulderGeo, plasticMat);
      shoulder.position.y = 1.26;
      g.add(shoulder);

      // Cuello angosto
      const neckGeo = new THREE.CylinderGeometry(0.3, 0.34, 0.22, 24);
      const neck = new THREE.Mesh(neckGeo, plasticMat);
      neck.position.y = 1.56;
      g.add(neck);

      // Tapa negra acanalada (varios cilindros finos simulando el grip)
      const capGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.34, 24);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 1.82;
      g.add(cap);
      for (let i = 0; i < 24; i++){
        const a = (i / 24) * Math.PI * 2;
        const ridgeGeo = new THREE.BoxGeometry(0.025, 0.32, 0.04);
        const ridge = new THREE.Mesh(ridgeGeo, capMat);
        ridge.position.set(Math.cos(a) * 0.375, 1.82, Math.sin(a) * 0.375);
        ridge.rotation.y = a;
        g.add(ridge);
      }

      // Etiqueta envolvente con textura generada (layout propio, datos reales)
      const labelTexture = makeLabelTexture(p);
      const labelGeo = new THREE.CylinderGeometry(0.81, 0.85, 1.95, 28, 1, true);
      const labelMat = new THREE.MeshPhongMaterial({ map: labelTexture, side: THREE.DoubleSide, shininess: 15 });
      const label = new THREE.Mesh(labelGeo, labelMat);
      label.position.y = -0.05;
      g.add(label);

      return g;
    }

    function setProduct(key){
      if (group) scene.remove(group);
      const p = PRODUCTS[key] || PRODUCTS['qf-lpu30'];
      group = p.type === 'bottle' ? buildBottle(p) : buildJug(p);
      group.rotation.x = rotX;
      group.rotation.y = rotY;
      scene.add(group);
    }

    function init(){
      scene = new THREE.Scene();

      const width = container.clientWidth, height = container.clientHeight;
      camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
      camera.position.set(0, 0.3, 5.2);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

      const ambient = new THREE.AmbientLight(0xffffff, 0.55);
      scene.add(ambient);
      const key = new THREE.DirectionalLight(0xffffff, 0.9);
      key.position.set(3, 4, 5);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x3DAE2B, 0.35);
      rim.position.set(-4, 1, -3);
      scene.add(rim);

      setProduct(select.value);
      animate();
    }

    function animate(){
      requestAnimationFrame(animate);
      if (!isDragging && autoRotate){
        targetRotY += 0.004;
      }
      rotY += (targetRotY - rotY) * 0.12;
      if (group){
        group.rotation.y = rotY;
        group.rotation.x = rotX;
      }
      renderer.render(scene, camera);
    }

    // ----- Interacción de arrastre (sin OrbitControls) -----
    function onPointerDown(x, y){
      isDragging = true;
      lastX = x; lastY = y;
      container.classList.add('dragging');
      if (hint) hint.style.opacity = '0';
    }
    function onPointerMove(x, y){
      if (!isDragging) return;
      const dx = x - lastX, dy = y - lastY;
      targetRotY += dx * 0.01;
      rotY += dx * 0.01;
      rotX += dy * 0.008;
      rotX = Math.max(-0.6, Math.min(0.6, rotX));
      lastX = x; lastY = y;
    }
    function onPointerUp(){
      isDragging = false;
      container.classList.remove('dragging');
    }

    container.addEventListener('mousedown', (e) => onPointerDown(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => onPointerMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', onPointerUp);

    container.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      onPointerDown(t.clientX, t.clientY);
    }, { passive: true });
    container.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      onPointerMove(t.clientX, t.clientY);
    }, { passive: true });
    container.addEventListener('touchend', onPointerUp);

    select.addEventListener('change', () => setProduct(select.value));

    window.addEventListener('resize', () => {
      const width = container.clientWidth, height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });

    init();
  })();
