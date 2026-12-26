import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../supabase.service';

export type Idioma = 'es' | 'en';

export interface Combo {
  id: number;
  sabores: string[];
  stock: number;
  updatedAt?: string;
}

export interface Producto {
  id: number;
  nombre: string;
  precioEur: number;
  tipo: string;
  color: string;
  emoji: string;
  imagen?: string;
  combos: Combo[];
}

@Component({
  selector: 'app-vaper-list-public',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="catalog">

      <!-- Burbujas de fondo -->
      <div class="bubble b1"></div>
      <div class="bubble b2"></div>
      <div class="bubble b3"></div>

      <div class="content">

        <!-- Header -->
        <header class="header">
          <div class="lang" role="group" aria-label="Idioma / Language">
            <button type="button" [class.on]="lang === 'es'" (click)="setLang('es')">ES</button>
            <button type="button" [class.on]="lang === 'en'" (click)="setLang('en')">EN</button>
          </div>
          <p class="eyebrow">{{ t.eyebrow }}</p>
          <div class="logo-wrap">
            <div class="logo">💨</div>
          </div>
          <h1>Stock Vapers</h1>
          <p class="updated" *ngIf="ultimaActualizacion">
            <span class="live-dot"></span>
            {{ t.actualizado }}: {{ ultimaActualizacion | date:'dd/MM/yyyy HH:mm' }}
          </p>
        </header>

        <!-- Barra fija: buscador + filtros -->
        <div class="toolbar">

        <!-- Buscador -->
        <div class="search-wrap">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            class="search-input"
            [placeholder]="t.buscar"
            [(ngModel)]="busqueda"
          >
          <button class="search-clear" *ngIf="busqueda" (click)="busqueda = ''">✕</button>
        </div>

        <!-- Filtro por chips -->
        <div class="chips-scroll">
          <button
            *ngFor="let f of filtros"
            class="chip"
            [class.chip-active]="filtroActivo === f.value"
            (click)="filtroActivo = f.value"
          >
            <span class="chip-icon">{{ f.icon }}</span>{{ f.value === 'all' ? t.todos : f.label }}
          </button>
        </div>

        </div>

        <!-- Contador -->
        <p class="count">{{ contador() }}</p>

        <!-- Cards -->
        <div class="grid">
          <div class="card" [class.card-proximo]="!!llegada(producto)" *ngFor="let producto of productosFiltrados; trackBy: trackProducto">

            <!-- Imagen -->
            <div class="card-img" [class.card-img-full]="fotoCompleta(producto)" [style.background]="producto.color">
              <img *ngIf="producto.imagen"
                   [src]="producto.imagen"
                   [alt]="producto.nombre"
                   loading="lazy"
                   class="photo">
              <span *ngIf="!producto.imagen" class="emoji-big">{{ producto.emoji }}</span>

              <!-- Cinta: stock que aún no ha llegado -->
              <div class="ribbon" *ngIf="llegada(producto)">
                ⏳ {{ t.proximamente }}
              </div>

              <!-- Stock total badge -->
              <div class="stock-badge"
                   [class.stock-ok]="stockTotal(producto) > 5"
                   [class.stock-warn]="stockTotal(producto) > 0 && stockTotal(producto) <= 5"
                   [class.stock-out]="stockTotal(producto) === 0">
                💨
                <span class="stock-num">{{ stockTotal(producto) }}</span>
                <span class="stock-lbl">{{ llegada(producto) ? t.udsPrevistas : t.udsTotales }}</span>
              </div>
            </div>

            <!-- Cuerpo -->
            <div class="card-body">

              <div class="card-top">
                <h2 class="name">{{ producto.nombre }}</h2>
                <span class="price">{{ producto.precioEur }}€</span>
              </div>

              <hr class="sep">

              <p class="flavors-label">🌈 {{ llegada(producto) ? t.combosLlegaran : t.combosDisp }}</p>
              <ul class="flavors">
                <li *ngFor="let c of producto.combos; let i = index; trackBy: trackCombo"
                    [style.animation-delay]="(i * 50) + 'ms'">
                  <div class="combo-flavors">
                    <span class="flavor-pill" *ngFor="let sabor of c.sabores">{{ tr(sabor) }}</span>
                  </div>
                  <div class="combo-foot">
                    <div class="stock-wrap">
                      <span class="sabor-stock"
                            [class.stock-ok]="c.stock > 2"
                            [class.stock-warn]="c.stock === 2"
                            [class.stock-low]="c.stock === 1">
                        {{ c.stock }} {{ c.stock === 1 ? t.ud : t.uds }}
                      </span>
                      <span class="ultimas" *ngIf="c.stock <= 2 && !llegada(producto)">{{ t.ultimas }}</span>
                    </div>
                    <a class="wa-btn"
                      [href]="pedirLink(producto, c)"
                      target="_blank"
                      rel="noopener">
                      💬 {{ t.pedir }}
                    </a>
                  </div>
                </li>
              </ul>

            </div>
          </div>
        </div>

        <!-- Cargando -->
        <div class="grid" *ngIf="cargando">
          <div class="card skeleton" *ngFor="let n of [1, 2]">
            <div class="sk-img"></div>
            <div class="sk-body">
              <div class="sk-line w60"></div>
              <div class="sk-line"></div>
              <div class="sk-line"></div>
              <div class="sk-line w80"></div>
            </div>
          </div>
        </div>

        <!-- Error -->
        <div class="empty" *ngIf="!cargando && error && productos.length === 0">
          <span>⚠️</span>
          <p>{{ t.error }}</p>
          <button class="retry-btn" (click)="cargar()">{{ t.reintentar }}</button>
        </div>

        <!-- Empty -->
        <div class="empty" *ngIf="!cargando && !error && productosFiltrados.length === 0">
          <span>🔍</span>
          <p>{{ t.vacio }}</p>
        </div>

        <!-- Aviso legal -->
        <p class="aviso">
          🔞 {{ t.aviso }}
        </p>

      </div>
    </div>
  `,
  styles: [`
    /* Foto a ancho completo (carteles con todos los sabores) */
    .card-img.card-img-full { height: auto; display: block; }
    .card-img-full .photo {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 1 / 1;
      padding: 0;
      object-fit: cover;
      filter: none;
    }
    .card-img-full::after { display: none; }
    .card-img-full .stock-badge { right: auto; left: 1rem; }

    /* Selector de idioma */
    .lang {
      position: absolute;
      top: 1rem;
      right: 0;
      display: inline-flex;
      padding: 3px;
      border-radius: 50px;
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.12);
    }
    .lang button {
      border: none;
      background: transparent;
      color: rgba(255,255,255,0.55);
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      padding: 0.3rem 0.7rem;
      border-radius: 50px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .lang button:hover { color: white; }
    .lang button.on {
      background: linear-gradient(135deg, var(--violet-deep), var(--magenta-deep));
      color: white;
    }

    /* Producto que todavía no ha llegado */
    .card-proximo { border-color: rgba(251,191,36,0.35); }
    .ribbon {
      position: absolute;
      top: 1rem;
      left: 1rem;
      z-index: 2;
      max-width: calc(100% - 2rem);
      padding: 0.5rem 0.95rem;
      border-radius: 50px;
      background: linear-gradient(135deg, #f59e0b, #f97316);
      color: #1a1205;
      font-family: var(--font-mono);
      font-size: 0.74rem;
      font-weight: 800;
      line-height: 1.25;
      letter-spacing: 0.01em;
      box-shadow: 0 6px 18px rgba(249,115,22,0.45);
    }

    .ultimas {
      margin-left: 0.4rem;
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 700;
      color: #fb923c;
      letter-spacing: 0.02em;
    }
    .retry-btn {
      margin-top: 1rem;
      padding: 0.6rem 1.4rem;
      border: none;
      border-radius: 999px;
      background: linear-gradient(135deg, var(--violet), var(--magenta));
      color: white;
      font-family: var(--font-mono);
      font-weight: 700;
      cursor: pointer;
    }
    .aviso {
      margin-top: 2rem;
      text-align: center;
      font-family: var(--font-mono);
      font-size: 0.75rem;
      color: rgba(255,255,255,0.4);
      line-height: 1.5;
    }

    .updated {
      display: inline-flex;
      align-items: center;
      margin-top: 0.9rem;
      padding: 0.4rem 0.9rem;
      border-radius: 50px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      font-family: var(--font-mono);
      font-size: 0.74rem;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.65);
      letter-spacing: 0.02em;
    }
    .live-dot {
      width: 7px;
      height: 7px;
      margin-right: 0.5rem;
      border-radius: 50%;
      background: var(--mint);
      animation: ping 2s infinite;
    }
    @keyframes ping {
      0%   { box-shadow: 0 0 0 0 rgba(45,212,167,0.6); }
      70%  { box-shadow: 0 0 0 7px rgba(45,212,167,0); }
      100% { box-shadow: 0 0 0 0 rgba(45,212,167,0); }
    }

    /* Barra fija de búsqueda + filtros */
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 5;
      margin: 0 -1rem;
      padding: 0.75rem 1rem 0.25rem;
      background: linear-gradient(180deg, rgba(10,9,19,0.96) 75%, rgba(10,9,19,0));
      backdrop-filter: blur(10px);
    }

    /* Combos: sabores en píldoras */
    .combo-flavors { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .flavor-pill {
      padding: 0.3rem 0.7rem;
      border-radius: 50px;
      background: rgba(255,255,255,0.07);
      border: 1px solid rgba(255,255,255,0.1);
      color: rgba(255,255,255,0.9);
      font-size: 0.82rem;
      font-weight: 500;
      line-height: 1.3;
    }
    .combo-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }
    .stock-wrap { display: flex; align-items: center; gap: 0.4rem; }

    /* Animaciones de entrada */
    @keyframes rise {
      from { opacity: 0; transform: translateY(14px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .card { animation: rise 0.5s ease both; }
    .flavors li { animation: rise 0.45s ease both; }

    /* Carga (skeleton) */
    .skeleton { pointer-events: none; }
    .sk-img, .sk-line {
      background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.04) 75%);
      background-size: 200% 100%;
      animation: shimmer 1.4s infinite linear;
    }
    .sk-img  { height: 220px; }
    .sk-body { padding: 1.5rem; display: flex; flex-direction: column; gap: 0.8rem; }
    .sk-line { height: 18px; border-radius: 8px; }
    .sk-line.w60 { width: 60%; height: 24px; }
    .sk-line.w80 { width: 80%; }
    @keyframes shimmer { to { background-position: -200% 0; } }

    /* Escritorio: dos columnas */
    @media (min-width: 900px) {
      .content { max-width: 1040px; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; align-items: start; }
      .toolbar { margin: 0; padding-left: 0; padding-right: 0; }
    }

    @media (prefers-reduced-motion: reduce) {
      .bubble, .logo, .logo-wrap::before, .card, .flavors li, .live-dot, .sk-img, .sk-line {
        animation: none !important;
      }
    }

    /* ── Reset ── */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    /* ── Paleta de marca ── */
    .catalog {
      --ink-950: #0a0913;
      --ink-900: #14122a;
      --violet: #8b5cf6;
      --violet-deep: #6d28d9;
      --magenta: #ec4899;
      --magenta-deep: #db2777;
      --amber: #fbbf24;
      --mint: #2dd4a7;
      --rose: #fb5271;
      --font-display: 'Unbounded', -apple-system, sans-serif;
      --font-mono: 'Space Grotesk', -apple-system, sans-serif;
    }

    /* ── Contenedor principal ── */
    .catalog {
      min-height: 100vh;
      background:
        radial-gradient(ellipse 80% 50% at 50% -10%, rgba(139,92,246,0.16), transparent),
        linear-gradient(180deg, var(--ink-950), var(--ink-900));
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      overflow-x: clip;
      position: relative;
      padding-bottom: 3rem;
    }

    /* ── Burbujas de fondo ── */
    .bubble {
      position: fixed;
      border-radius: 50%;
      filter: blur(80px);
      opacity: 0.12;
      pointer-events: none;
      animation: float 20s ease-in-out infinite;
    }
    .b1 { width: 300px; height: 300px; background: radial-gradient(circle, #8b5cf6, transparent); top: 10%; left: -8%; animation-delay: 0s; }
    .b2 { width: 250px; height: 250px; background: radial-gradient(circle, #ec4899, transparent); top: 50%; right: -8%; animation-delay: 6s; }
    .b3 { width: 200px; height: 200px; background: radial-gradient(circle, #3b82f6, transparent); bottom: 20%; left: 40%; animation-delay: 12s; }

    @keyframes float {
      0%, 100% { transform: translate(0, 0) scale(1); }
      33%       { transform: translate(20px, -20px) scale(1.08); }
      66%       { transform: translate(-15px, 15px) scale(0.93); }
    }

    /* ── Contenido centrado ── */
    .content {
      position: relative;
      z-index: 1;
      max-width: 520px;
      margin: 0 auto;
      padding: 0 1rem;
    }

    /* ── Header ── */
    .header {
      position: relative;
      text-align: center;
      padding: 2.5rem 0 1.5rem;
    }
    .eyebrow {
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.22em;
      color: var(--violet);
      margin-bottom: 0.9rem;
    }
    .logo-wrap {
      position: relative;
      display: inline-block;
      margin-bottom: 0.5rem;
    }
    .logo-wrap::before {
      content: '';
      position: absolute;
      inset: -30px;
      background:
        radial-gradient(circle at 30% 70%, rgba(139,92,246,0.35), transparent 60%),
        radial-gradient(circle at 70% 30%, rgba(236,72,153,0.3), transparent 60%);
      filter: blur(18px);
      animation: wisp 6s ease-in-out infinite;
      z-index: -1;
    }
    @keyframes wisp {
      0%, 100% { transform: rotate(0deg) scale(1); opacity: 0.8; }
      50%       { transform: rotate(12deg) scale(1.15); opacity: 1; }
    }
    .logo {
      font-size: 3.5rem;
      display: block;
      filter: drop-shadow(0 0 18px rgba(139, 92, 246, 0.5));
      animation: bounce 3s ease-in-out infinite;
    }
    @keyframes bounce {
      0%, 100% { transform: translateY(0); }
      50%       { transform: translateY(-12px); }
    }
    h1 {
      font-family: var(--font-display);
      font-size: clamp(1.7rem, 6vw, 2.35rem);
      font-weight: 800;
      background: linear-gradient(135deg, #fff 0%, #c4b5fd 50%, #f9a8d4 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      letter-spacing: -0.02em;
    }

    /* ── Buscador ── */
    .search-wrap {
      position: relative;
      margin-bottom: 1rem;
      display: flex;
      align-items: center;
    }
    .search-icon {
      position: absolute;
      left: 1.1rem;
      font-size: 0.95rem;
      opacity: 0.5;
      pointer-events: none;
    }
    .search-input {
      width: 100%;
      padding: 0.85rem 2.75rem 0.85rem 2.5rem;
      background: rgba(255,255,255,0.04);
      border: 1.5px solid rgba(255,255,255,0.12);
      border-radius: 1rem;
      color: white;
      font-family: var(--font-mono);
      font-size: 0.95rem;
      font-weight: 500;
      transition: border-color 0.2s, background 0.2s;
    }
    .search-input::placeholder { color: rgba(255,255,255,0.35); font-weight: 500; }
    .search-input:hover  { border-color: rgba(139,92,246,0.5); }
    .search-input:focus  { outline: none; border-color: var(--violet); background: rgba(139,92,246,0.06); box-shadow: 0 0 0 3px rgba(139,92,246,0.2); }
    .search-clear {
      position: absolute;
      right: 0.9rem;
      background: rgba(255,255,255,0.1);
      border: none;
      color: rgba(255,255,255,0.6);
      width: 1.6rem;
      height: 1.6rem;
      border-radius: 50%;
      cursor: pointer;
      font-size: 0.75rem;
    }
    .search-clear:hover { background: rgba(255,255,255,0.2); }

    /* ── Filtro chips ── */
    .chips-scroll {
      display: flex;
      gap: 0.6rem;
      overflow-x: auto;
      padding-bottom: 0.5rem;
      margin-bottom: 0.5rem;
      scrollbar-width: none;
      padding-right: 2rem;
      -webkit-mask-image: linear-gradient(90deg, #000 88%, transparent);
      mask-image: linear-gradient(90deg, #000 88%, transparent);
    }
    .chips-scroll::-webkit-scrollbar { display: none; }
    .chip {
      flex: 0 0 auto;
      padding: 0.55rem 1.1rem;
      background: rgba(255,255,255,0.05);
      border: 1.5px solid rgba(255,255,255,0.12);
      border-radius: 50px;
      color: rgba(255,255,255,0.6);
      font-family: var(--font-mono);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.2s ease;
    }
    .chip-icon { margin-right: 0.4rem; }
    .chip:hover { border-color: rgba(139,92,246,0.5); color: white; background: rgba(139,92,246,0.1); }
    .chip-active {
      background: linear-gradient(135deg, var(--violet-deep), var(--magenta-deep));
      border-color: transparent;
      color: white;
      font-weight: 700;
      box-shadow: 0 4px 18px rgba(139,92,246,0.45);
    }

    /* ── Contador ── */
    .count {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      font-weight: 500;
      color: rgba(255,255,255,0.3);
      margin-bottom: 1.5rem;
      padding-left: 0.25rem;
    }

    /* ── Grid de cards ── */
    .grid {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    /* ── Card ── */
    .card {
      background: rgba(255,255,255,0.05);
      border: 1.5px solid rgba(255,255,255,0.1);
      border-radius: 1.75rem;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08);
      transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
    }
    .card:hover {
      border-color: rgba(139,92,246,0.4);
      box-shadow: 0 14px 46px rgba(0,0,0,0.5), 0 0 0 1px rgba(139,92,246,0.15), inset 0 1px 0 rgba(255,255,255,0.08);
    }
    .card:active { transform: scale(0.98); }

    /* Imagen */
    .card-img {
      position: relative;
      height: 240px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .card-img::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, transparent 55%, rgba(0,0,0,0.35) 100%);
      pointer-events: none;
    }
    .photo {
      width: 100%;
      height: 100%;
      object-fit: contain;
      padding: 1.1rem;
      filter: drop-shadow(0 8px 20px rgba(0,0,0,0.4));
      transition: transform 0.3s ease;
    }
    .card:hover .photo { transform: scale(1.04); }
    .emoji-big { font-size: 5.5rem; }

    /* Stock badge (total del producto) */
    .stock-badge {
      position: absolute;
      bottom: 1rem;
      right: 1rem;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.6rem 1rem;
      background: rgba(10,9,19,0.82);
      backdrop-filter: blur(16px);
      border-radius: 1rem;
      border: 1.5px solid rgba(255,255,255,0.12);
      font-size: 1.1rem;
    }
    .stock-num {
      font-family: var(--font-mono);
      font-size: 1.3rem;
      font-weight: 700;
      color: white;
    }
    .stock-lbl {
      font-family: var(--font-mono);
      font-size: 0.62rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-weight: 600;
      color: rgba(255,255,255,0.5);
    }

    /* Colores de stock (badge total) */
    .stock-badge.stock-ok   { border-color: rgba(45,212,167,0.45); }
    .stock-badge.stock-ok   .stock-num { color: var(--mint); }
    .stock-badge.stock-warn { border-color: rgba(251,191,36,0.45); animation: pulse-warn 2s infinite; }
    .stock-badge.stock-warn .stock-num { color: var(--amber); }
    .stock-badge.stock-out  { border-color: rgba(251,82,113,0.5); }
    .stock-badge.stock-out  .stock-num { color: var(--rose); }

    @keyframes pulse-warn {
      0%, 100% { box-shadow: 0 4px 20px rgba(251,191,36,0.2); }
      50%       { box-shadow: 0 4px 20px rgba(251,191,36,0.5); }
    }

    /* Cuerpo de la card */
    .card-body { padding: 1.5rem; }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .name {
      color: white;
      font-size: 1.3rem;
      font-weight: 800;
      letter-spacing: -0.01em;
      flex: 1;
    }
    .price {
      position: relative;
      background: linear-gradient(135deg, var(--violet-deep), var(--magenta-deep));
      color: white;
      padding: 0.6rem 1.2rem;
      border-radius: 0.6rem 1rem 1rem 0.6rem;
      font-family: var(--font-display);
      font-size: 1.15rem;
      font-weight: 700;
      white-space: nowrap;
      box-shadow: 0 4px 14px rgba(139,92,246,0.4);
    }
    .price::before {
      content: '';
      position: absolute;
      left: -4px;
      top: 50%;
      transform: translateY(-50%);
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--ink-900);
      border: 1.5px solid rgba(255,255,255,0.15);
    }

    .sep {
      border: none;
      border-top: 1px solid rgba(255,255,255,0.1);
      margin-bottom: 1rem;
    }

    .flavors-label {
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: rgba(255,255,255,0.45);
      margin-bottom: 0.75rem;
    }

    .flavors {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .flavors li {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 0.7rem;
      padding: 0.8rem 0.9rem;
      border-left: 3px solid transparent;
      border-image: linear-gradient(180deg, var(--violet), var(--magenta)) 1;
      background: rgba(255,255,255,0.025);
      border-radius: 0 0.6rem 0.6rem 0;
      transition: background 0.2s ease;
    }
    .flavors li:hover { background: rgba(255,255,255,0.05); }
    .flavors li.sabor-out {
      border-image: linear-gradient(180deg, rgba(251,82,113,0.5), rgba(251,82,113,0.2)) 1;
      opacity: 0.5;
    }
    .sabor-info {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      min-width: 0;
    }
    .sabor-nombre {
      color: rgba(255,255,255,0.88);
      font-size: 0.9rem;
      font-weight: 500;
      line-height: 1.35;
    }
    .sabor-stock {
      align-self: flex-start;
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      padding: 0.15rem 0.5rem;
      border-radius: 50px;
      background: rgba(255,255,255,0.06);
    }
    .sabor-stock.stock-ok   { color: var(--mint);  background: rgba(45,212,167,0.12); }
    .sabor-stock.stock-warn { color: var(--amber); background: rgba(251,191,36,0.12); }
    .sabor-stock.stock-low  { color: #fb923c;      background: rgba(251,146,60,0.12); }
    .sabor-stock.stock-out  { color: var(--rose);  background: rgba(251,82,113,0.12); }

    .wa-btn {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.5rem 0.9rem;
      background: linear-gradient(135deg, #16a34a, #22c55e);
      border: none;
      border-radius: 50px;
      color: white;
      font-family: var(--font-mono);
      font-size: 0.78rem;
      font-weight: 700;
      text-decoration: none;
      white-space: nowrap;
      box-shadow: 0 3px 10px rgba(34,197,94,0.35);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .wa-btn:hover { transform: translateY(-1px); box-shadow: 0 5px 16px rgba(34,197,94,0.5); }
    .wa-btn:active { transform: translateY(0); }

    /* ── Empty state ── */
    .empty {
      text-align: center;
      padding: 4rem 2rem;
      color: rgba(255,255,255,0.35);
    }
    .empty span { font-size: 3.5rem; display: block; margin-bottom: 0.75rem; opacity: 0.4; }
    .empty p    { font-family: var(--font-mono); font-size: 0.95rem; }

    /* ── Responsive ── */
    @media (min-width: 420px) {
      .card-img { height: 260px; }
    }
  `]
})
export class VaperListPublicComponent implements OnInit, OnDestroy {
  /** Número de WhatsApp del negocio, en formato internacional sin '+' ni espacios. */
  private readonly whatsappNumero = '34640635155';

  filtroActivo = 'all';
  busqueda = '';
  productos: Producto[] = [];
  cargando = true;
  error = false;
  private refrescoId?: ReturnType<typeof setInterval>;
  private readonly refrescoMs = 60_000;

  filtros = [
    { label: 'Todos',                       value: 'all',      icon: '📦' },
    { label: 'VapSolo 160K',                value: '160k',     icon: '👑' },
    { label: 'VapSolo 65K',                 value: '65k',      icon: '🌈' },
    { label: 'ZOOY SISHA 50K',              value: '50k-ZOOY', icon: '💎' },
  ];

  lang: Idioma = 'es';

  private readonly textos = {
    es: {
      eyebrow: 'Catálogo en vivo',
      actualizado: 'Última actualización',
      buscar: 'Buscar producto o sabor...',
      todos: 'Todos',
      udsTotales: 'uds. totales',
      udsPrevistas: 'uds. previstas',
      proximamente: 'Próximamente',
      combosDisp: 'Combos disponibles',
      combosLlegaran: 'Combos que llegarán',
      ud: 'ud.',
      uds: 'uds.',
      ultimas: '¡Últimas!',
      pedir: 'Pedir',
      error: 'No hemos podido cargar el catálogo. Revisa tu conexión e inténtalo de nuevo.',
      reintentar: 'Reintentar',
      vacio: 'No hay productos que coincidan con tu búsqueda',
      aviso: 'Venta exclusiva a mayores de 18 años. Los productos con nicotina crean adicción.',
      producto: 'producto',
      productos: 'productos',
    },
    en: {
      eyebrow: 'Live catalogue',
      actualizado: 'Last updated',
      buscar: 'Search product or flavour...',
      todos: 'All',
      udsTotales: 'units in stock',
      udsPrevistas: 'units expected',
      proximamente: 'Coming soon',
      combosDisp: 'Available combos',
      combosLlegaran: 'Incoming combos',
      ud: 'unit',
      uds: 'units',
      ultimas: 'Last ones!',
      pedir: 'Order',
      error: 'We could not load the catalogue. Check your connection and try again.',
      reintentar: 'Try again',
      vacio: 'No products match your search',
      aviso: 'Sales to adults aged 18+ only. Nicotine products are addictive.',
      producto: 'product',
      productos: 'products',
    },
  };

  get t() { return this.textos[this.lang]; }

  /** Pares [español, inglés] para traducir los nombres de los sabores. */
  private static readonly PARES: [string, string][] = [
    ['Lima Limón', 'Lemon Lime'], ['Fresa Ice', 'Strawberry Ice'],
    ['Frambuesa y Sandía', 'Raspberry Watermelon'], ['Cereza Fizzy', 'Fizzy Cherry'],
    ['Sandía y Coco', 'Watermelon Coconut'], ['Cereza y Bayas', 'Cherry Berry'],
    ['Arándano y Grosella', 'Blueberry Currant'], ['Mora y Frambuesa Roja', 'Blackberry Red Raspberry'],
    ['Tarta de Queso', 'Cheesecake'], ['Lima y Maracuyá', 'Lime Passion Fruit'],
    ['Cereza Cola', 'Cherry Cola'], ['Fresa y Sandía', 'Strawberry Watermelon'],
    ['Pomelo Refrescante', 'Grapefruit Refresher'], ['Melocotón Jugoso Ice', 'Juicy Peach Ice'],
    ['Fresa y Mango', 'Strawberry Mango'], ['Limonada Blue Razz', 'Blue Razz Lemonade'],
    ['Helado de Vainilla', 'Vanilla Ice Cream'], ['Triple Frutos Rojos Ácidos', 'Sour Triple Berry'],
    ['Vainilla Cola', 'Vanilla Cola'], ['Limón y Melocotón', 'Lemon Peach'],
    ['Fresa, Frambuesa y Cereza Ice', 'Strawberry Raspberry Cherry Ice'], ['Uva Ice', 'Grape Ice'],
    ['Frutos Rojos', 'Mixed Berry'], ['Frutos Rojos', 'Mixed Berries'],
    ['Cereza y Limón', 'Cherry Lemon'], ['Fresa, Sandía y Chicle', 'Strawberry Watermelon Bubblegum'],
    ['Fresa y Kiwi', 'Strawberry Kiwi'], ['Manzana y Melocotón', 'Apple Peach'],
    ['Arándano y Sandía', 'Blueberry Watermelon'], ['Fruta del Dragón, Plátano y Cereza', 'Dragon Fruit Banana Cherry'],
    ['Explosión de Uva', 'Grape Burst'], ['Lichi Ice', 'Lychee Ice'],
    ['Kiwi, Maracuyá y Guayaba', 'Kiwi Passion Fruit Guava'], ['Melocotón y Frutos Rojos', 'Peach Berry'],
    ['Limonada Rosa', 'Pink Lemonade'], ['Fresa y Plátano', 'Strawberry Banana'],
    ['Sandía Ice', 'Watermelon Ice'], ['Black Ice, Fruta del Dragón y Fresa', 'Black Ice Dragon Fruit Strawberry'],
    ['Cereza Blue Razz', 'Blue Razz Cherry'], ['Mango y Piña', 'Mango Pineapple'],
    ['Mora y Menta', 'Blackberry Mint'], ['Sandía y Cereza', 'Watermelon Cherry'],
    ['Té de Frutas Frescas', 'Fresh Fruit Tea'], ['Té Helado de Melocotón', 'Peach Iced Tea'],
    ['Arándano Ice', 'Blueberry Ice'], ['Grosella Negra Ice', 'Black Currant Ice'],
    ['Mango, Melocotón y Sandía', 'Mango Peach Watermelon'], ['Arándano y Frambuesa', 'Blueberry Raspberry'],
    ['Arándano y Chicle', 'Blueberry Bubblegum'], ['Batido de Piña', 'Pineapple Shake'],
    ['Sandía Bull', 'Watermelon Bull'], ['Melón Triple', 'Triple Melon'],
    ['Fruta Tropical', 'Tropical Fruit'], ['Algodón de Azúcar', 'Cotton Candy'],
    ['Menta Fresca', 'Fresh Mint'], ['Refresco de Bayas', 'Berry Soda'],
    ['Melocotón, Mango y Piña', 'Peach Mango Pineapple'], ['Uva Sakura', 'Sakura Grape'],
    ['Triple Frutos Rojos', 'Triple Berry'], ['Manzana Ácida Ice', 'Sour Apple Ice'],
    ['Chicle de Maracuyá y Arándano Rojo', 'Passion Fruit Cranberry Gum'],
    ['Fresa Red Bull Ice', 'Strawberry Red Bull Ice'], ['Ositos de Gominola', 'Gummy Bears'],
    ['Maracuyá y Kiwi', 'Passion Fruit Kiwi'], ['Black Ice Pitaya y Fresa', 'Black Ice Pitaya Strawberry'],
    ['Lima Menta', 'Lime Mint'], ['Menta Ice', 'Mint Ice'],
  ];

  private readonly esAEn = new Map<string, string>();
  private readonly enAEs = new Map<string, string>();

  constructor(private supabaseService: SupabaseService) {
    for (const [es, en] of VaperListPublicComponent.PARES) {
      if (!this.esAEn.has(this.norm(es))) this.esAEn.set(this.norm(es), en);
      if (!this.enAEs.has(this.norm(en))) this.enAEs.set(this.norm(en), es);
    }
    try {
      const guardado = localStorage.getItem('lang');
      if (guardado === 'es' || guardado === 'en') this.lang = guardado;
      else if (!navigator.language.toLowerCase().startsWith('es')) this.lang = 'en';
    } catch { /* sin almacenamiento: nos quedamos con el idioma por defecto */ }
    document.documentElement.lang = this.lang;
  }

  setLang(l: Idioma): void {
    this.lang = l;
    try { localStorage.setItem('lang', l); } catch { /* ignorar */ }
    document.documentElement.lang = l;
  }

  contador(): string {
    const n = this.productosFiltrados.length;
    return `${n} ${n === 1 ? this.t.producto : this.t.productos}`;
  }

  /** Minúsculas y sin tildes, para comparar y buscar. */
  private norm(s: string): string {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  /** Traduce el nombre de un sabor (conservando sus emojis) al idioma pedido. */
  tr(sabor: string, idioma: Idioma = this.lang): string {
    const m = sabor.match(/^([^\p{L}]*)(.*)$/u);
    if (!m) return sabor;
    const mapa = idioma === 'es' ? this.enAEs : this.esAEn;
    const res = mapa.get(this.norm(m[2]));
    return res ? m[1] + res : sabor;
  }

  async ngOnInit(): Promise<void> {
    await this.cargar();
    // Refresco automático cada 60 s, sin spinner
    this.refrescoId = setInterval(() => this.cargar(true), this.refrescoMs);
  }

  ngOnDestroy(): void {
    if (this.refrescoId) clearInterval(this.refrescoId);
  }

  async cargar(silencioso = false): Promise<void> {
    if (!silencioso) {
      this.cargando = true;
      this.error = false;
    }

    const { data, error } = await this.supabaseService.cargarProductos();

    if (error || !data) {
      // En un refresco silencioso conservamos lo que ya se veía
      if (!silencioso || this.productos.length === 0) this.error = true;
      this.cargando = false;
      return;
    }

    this.error = false;
    this.productos = data.map((p: any) => ({
      id: p.id,
      nombre: p.nombre,
      precioEur: p.precio_eur,
      tipo: p.tipo,
      color: p.color,
      emoji: p.emoji,
      imagen: p.imagen,
      combos: (p.combos ?? []).map((c: any) => ({
        id: c.id,
        sabores: c.sabores,
        stock: c.stock,
        updatedAt: c.updated_at
      }))
    }));

    this.cargando = false;
  }

  get ultimaActualizacion(): Date | null {
    const fechas = this.productos
      .flatMap(p => p.combos)
      .map(c => (c.updatedAt ? new Date(c.updatedAt).getTime() : 0));
    const max = Math.max(0, ...fechas);
    return max ? new Date(max) : null;
  }

  /** Productos con la etiqueta «Próximamente». Cuando llegue el stock, quita su tipo de esta lista. */
  private readonly proximos: string[] = [];

  llegada(p: Producto): boolean {
    return this.proximos.includes(p.tipo);
  }

  /** Productos que van siempre arriba, en este orden (el resto sigue el orden de la base de datos). */
  private readonly destacados = ['160k', '65k'];

  /** Orden: destacados, luego el resto, y al final los «Próximamente». */
  private rango(p: Producto): number {
    if (this.llegada(p)) return this.destacados.length + 1;
    const i = this.destacados.indexOf(p.tipo);
    return i === -1 ? this.destacados.length : i;
  }

  /** Productos cuya foto es un cartel entero y se muestra completa, sin recortar. */
  private readonly fotosCompletas = ['65k'];

  fotoCompleta(p: Producto): boolean {
    return !!p.imagen && this.fotosCompletas.includes(p.tipo);
  }

  trackProducto(_: number, p: Producto): number { return p.id; }
  trackCombo(_: number, c: Combo): number { return c.id; }

  stockTotal(producto: Producto): number {
    return producto.combos.reduce((acc, c) => acc + c.stock, 0);
  }

  pedirLink(producto: Producto, combo: Combo): string {
    const mensaje = `Hola! Quiero pedir: ${producto.nombre} - Combo: ${combo.sabores.join(' + ')} (${producto.precioEur}€)`;
    return `https://wa.me/${this.whatsappNumero}?text=${encodeURIComponent(mensaje)}`;
  }

  get productosFiltrados(): Producto[] {
  let lista = this.productos;

  if (this.filtroActivo !== 'all') {
    lista = lista.filter(p => p.tipo === this.filtroActivo);
  }

  const q = this.norm(this.busqueda);

  return lista
    .map(p => ({
      ...p,
      combos: p.combos.filter(c =>
        c.stock > 0 &&
        (!q || this.norm(p.nombre).includes(q) || c.sabores.some(s =>
          this.norm(s).includes(q) || this.norm(this.tr(s, 'es')).includes(q) || this.norm(this.tr(s, 'en')).includes(q)))
      )
    }))
    .filter(p => p.combos.length > 0)
    .sort((a, b) => this.rango(a) - this.rango(b));
}
}