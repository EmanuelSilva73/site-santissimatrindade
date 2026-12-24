<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { heroCarousel, site } from '../data/site'

// Data de hoje em Teresina, para o banner sair do ar sozinho depois do evento
const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Fortaleza' })
const slides = heroCarousel.slides.filter((s) => !s.ate || s.ate >= hoje)

const current = ref(0)
const paused = ref(false)
const engaged = ref(false) // mouse ou foco do teclado dentro do banner
const running = computed(() => slides.length > 1 && !paused.value && !engaged.value)
let timer = null

function restartTimer() {
  clearInterval(timer)
  if (running.value) timer = setInterval(() => step(1), heroCarousel.autoplay_ms)
}
function step(n) {
  current.value = (current.value + n + slides.length) % slides.length
}
function select(i) {
  current.value = i
  restartTimer()
}

watch(running, restartTimer)
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) paused.value = true
  restartTimer()
})
onUnmounted(() => clearInterval(timer))

// Deslizar com o dedo
let startX = 0
let startY = 0
function onTouchStart(e) {
  startX = e.touches[0].clientX
  startY = e.touches[0].clientY
}
function onTouchEnd(e) {
  const dx = e.changedTouches[0].clientX - startX
  const dy = e.changedTouches[0].clientY - startY
  if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return
  step(dx < 0 ? 1 : -1)
  restartTimer()
}

const isPending = (text) => text.includes('[')
const clean = (text) => (isPending(text) ? `${text.replace(/[[\]]/g, '')} a confirmar` : text)
</script>

<template>
  <section
    id="inicio"
    class="hero"
    aria-roledescription="carrossel"
    aria-label="Destaques da paróquia"
    @mouseenter="engaged = true"
    @mouseleave="engaged = false"
    @focusin="engaged = $event.target.matches(':focus-visible')"
    @focusout="engaged = false"
    @touchstart.passive="onTouchStart"
    @touchend.passive="onTouchEnd"
  >
    <h1 class="hero-name">{{ site.name }}</h1>

    <div class="hero-stage">
      <article
        v-for="(s, i) in slides"
        :key="s.id"
        class="banner"
        :class="[`banner--${s.tom}`, { 'banner--active': i === current }]"
        :inert="i !== current"
        :aria-hidden="i !== current"
      >
        <img
          class="banner-photo"
          :src="s.foto.src"
          :alt="s.foto.alt"
          :loading="i === 0 ? 'eager' : 'lazy'"
        />
        <div class="banner-copy">
          <h2 class="banner-title">{{ s.titulo }}</h2>
          <p class="banner-text">{{ s.texto }}</p>
          <dl class="banner-times">
            <div v-for="h in s.horarios" :key="h.dia" class="banner-time">
              <dt :class="{ 'is-pending': isPending(h.dia) }">{{ clean(h.dia) }}</dt>
              <dd :class="{ 'is-pending': isPending(h.hora) }">{{ clean(h.hora) }}</dd>
            </div>
          </dl>
          <RouterLink class="banner-btn" :to="s.botao.to">{{ s.botao.label }}</RouterLink>
        </div>
      </article>
    </div>

    <div v-if="slides.length > 1" class="container hero-nav" role="group" aria-label="Escolher destaque">
      <button
        v-for="(s, i) in slides"
        :key="s.id"
        type="button"
        class="hero-tab"
        :class="{ 'hero-tab--active': i === current }"
        :aria-current="i === current"
        @click="select(i)"
      >
        {{ s.aba }}
      </button>
      <button
        type="button"
        class="hero-pause"
        :aria-label="paused ? 'Retomar a troca automática' : 'Pausar a troca automática'"
        @click="paused = !paused"
      >
        <v-icon :icon="paused ? 'mdi-play' : 'mdi-pause'" size="20" />
      </button>
    </div>
  </section>
</template>

<style scoped>
/* Título da página, só para leitores de tela e buscadores */
.hero-name {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.hero {
  position: relative;
}

/* Os banners ficam empilhados na mesma célula: a altura é a do maior e a página não pula. */
.hero-stage {
  display: grid;
}

.banner {
  --bg: var(--parish-maroon);
  --fg: #fff;
  --line: rgba(255, 255, 255, 0.28);
  --btn-bg: #fff;
  --btn-fg: var(--parish-maroon);
  grid-area: 1 / 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  background: var(--bg);
  color: var(--fg);
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.45s ease, visibility 0s 0.45s;
}

.banner--active {
  opacity: 1;
  visibility: visible;
  transition: opacity 0.45s ease;
}

.banner--azul {
  --bg: var(--parish-navy);
  --btn-fg: var(--parish-navy);
}

.banner--claro {
  --bg: var(--parish-cream-deep);
  --fg: var(--parish-navy);
  --line: rgba(27, 42, 74, 0.22);
  --btn-bg: var(--parish-maroon);
  --btn-fg: #fff;
}

.banner-photo {
  grid-column: 2;
  grid-row: 1;
  width: 100%;
  height: 100%;
  min-height: 480px;
  max-height: 620px;
  object-fit: cover;
}

.banner-copy {
  grid-column: 1;
  grid-row: 1;
  align-self: center;
  width: 100%;
  max-width: calc(var(--container-max) / 2);
  margin-left: auto;
  /* Alinha com o logo: 24px de margem que some quando a tela passa da largura do conteúdo */
  padding: 48px 56px 48px clamp(0px, calc(24px + var(--container-max) / 2 - 50vw), 24px);
}

.banner-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.5rem, 4.8vw, 4rem);
  font-weight: 600;
  line-height: 1.02;
  text-wrap: balance;
}

.banner-text {
  margin: 14px 0 26px;
  max-width: 36ch;
  font-size: 1.15rem;
  line-height: 1.45;
}

.banner-times {
  margin: 0 0 30px;
}

.banner-time {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 0;
  border-top: 1px solid var(--line);
}

.banner-time:last-child {
  border-bottom: 1px solid var(--line);
}

.banner-time dt {
  font-size: 1.1rem;
}

.banner-time dd {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 700;
  line-height: 1.2;
  text-align: right;
}

.banner-time .is-pending {
  font-size: 1rem;
  font-weight: 400;
  font-style: italic;
}

.banner-btn {
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  padding: 10px 26px;
  border-radius: var(--radius-pill);
  background: var(--btn-bg);
  color: var(--btn-fg);
  font-weight: 700;
}

.banner-btn:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.banner-btn:focus-visible {
  outline: 3px solid var(--fg);
  outline-offset: 3px;
}

.hero-nav {
  display: flex;
  align-items: stretch;
  gap: 28px;
}

.hero-tab,
.hero-pause {
  min-height: 52px;
  padding: 0 2px;
  border: 0;
  background: none;
  color: var(--parish-muted);
  font: inherit;
  cursor: pointer;
}

.hero-tab {
  border-top: 3px solid transparent;
  border-bottom: 3px solid transparent;
  font-size: 1.05rem;
}

.hero-tab--active {
  border-bottom-color: var(--parish-maroon);
  color: var(--parish-navy);
  font-weight: 700;
}

.hero-pause {
  width: 44px;
  margin-left: auto;
}

.hero-tab:hover,
.hero-pause:hover {
  color: var(--parish-maroon);
}

.hero-tab:focus-visible,
.hero-pause:focus-visible {
  outline: 2px solid var(--parish-maroon);
  outline-offset: -2px;
}

@media (max-width: 800px) {
  .banner {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr;
  }

  .banner-photo {
    grid-column: 1;
    height: 230px;
    min-height: 0;
  }

  .banner-copy {
    grid-row: 2;
    align-self: start;
    max-width: none;
    margin: 0;
    padding: 24px 24px 28px;
  }

  .banner-text {
    margin: 8px 0 18px;
    font-size: 1.05rem;
  }

  .banner-times {
    margin-bottom: 22px;
  }

  .banner-time {
    padding: 8px 0;
  }

  .banner-time dd {
    font-size: 1.4rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .banner,
  .banner--active {
    transition: none;
  }
}
</style>
