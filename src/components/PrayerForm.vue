<script setup>
import { computed, ref } from 'vue'
import { contact } from '../data/site'

const nome = ref('')
const pedido = ref('')
const podeLer = ref(false)
const aberto = ref(false)

/** Nada fica guardado no site: a mensagem sai do WhatsApp de quem pede. */
const link = computed(() => {
  const linhas = [
    '*Pedido de oração*',
    pedido.value.trim(),
    '',
    `Nome: ${nome.value.trim() || 'não informado'}`,
    `Pode ser lido durante a missa: ${podeLer.value ? 'sim' : 'não'}`,
  ]
  return `${contact.whatsapp_url}?text=${encodeURIComponent(linhas.join('\n'))}`
})

function enviar() {
  if (!pedido.value.trim()) return
  window.open(link.value, '_blank', 'noopener')
  aberto.value = true
}
</script>

<template>
  <form class="prayer-form" @submit.prevent="enviar">
    <label class="field">
      <span class="field__label">Seu nome (opcional)</span>
      <v-text-field v-model="nome" placeholder="Como quer ser lembrado" autocomplete="name" />
    </label>

    <label class="field">
      <span class="field__label">Seu pedido</span>
      <v-textarea v-model="pedido" placeholder="Escreva aqui a sua intenção" rows="5" required />
    </label>

    <v-checkbox v-model="podeLer" label="Pode ser lido durante a missa" color="maroon" />

    <v-btn
      class="btn-primary"
      type="submit"
      variant="flat"
      size="large"
      prepend-icon="mdi-whatsapp"
      :disabled="!pedido.trim()"
    >
      Enviar pelo WhatsApp
    </v-btn>

    <p v-if="aberto" class="prayer-form__hint" role="status">
      O WhatsApp abriu com o seu pedido escrito. Toque em enviar por lá para concluir. Se não abriu,
      <a class="text-link" :href="link" target="_blank" rel="noopener noreferrer">toque aqui</a>.
    </p>
  </form>
</template>

<style scoped>
.prayer-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field__label {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--parish-navy);
}

.prayer-form__hint {
  margin: 0;
  line-height: 1.55;
  color: var(--parish-ink);
}
</style>
