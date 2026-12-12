<script lang="ts">
  import { locale, translator } from './locale';
  import { buttonColour, isHex, setTheme, theme, themeColour, THEMES } from './theme';

  let t = $derived(translator($locale));
  let own = $derived(isHex($theme));
</script>

<section class="panel entry-form">
  <h2 id="app-colour">{t('App colour')}</h2>
  <p class="help">{t('Buttons, selected pages and charts use this colour.')}</p>
  <div class="theme-grid" role="radiogroup" aria-labelledby="app-colour">
    {#each THEMES as option (option.id)}
      <label class="theme-choice">
        <input class="sr-only" type="radio" name="app-theme" value={option.id} checked={$theme === option.id} onchange={() => setTheme(option.id)}>
        <span class="theme-dot" style:background={option.color} aria-hidden="true">{$theme === option.id ? '✓' : ''}</span>
        {t(option.label)}
      </label>
    {/each}
  </div>
  <label class="theme-own" class:chosen={own}>
    <input type="color" value={themeColour($theme).toLowerCase()} oninput={(event) => setTheme(event.currentTarget.value)}>
    <span>{t('Your own colour')}{#if own}<small>{themeColour($theme).toUpperCase()}</small>{/if}</span>
  </label>
  {#if own && buttonColour($theme) !== $theme}
    <p class="help">{t('This colour is pale, so it is darkened a little to keep button text clear.')}</p>
  {/if}
  <p class="help">{t('This colour applies to this device. Printed invoices keep their own accent colour.')}</p>
</section>
