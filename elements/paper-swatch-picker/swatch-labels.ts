/** Textos de `paper-swatch-picker`, en español e inglés. */
export interface SwatchPickerLabels {
  /** Del botón que lo despliega, y del panel. */
  choose: string;
  picker: string;
  /** Las vistas. */
  grid: string;
  list: string;
  custom: string;
  /** El editor de paletas. */
  rename: string;
  cancel: string;
  save: string;
  delete: string;
  /** `{name}`: la paleta. */
  confirmDelete: string;
  palette: string;
  manage: string;
  newPalette: string;
  duplicate: string;
  renameItem: string;
  /** El tirador que cambia el alto de la lista. */
  listHeight: string;
  empty: string;
  red: string;
  green: string;
  blue: string;
  brightness: string;
  opacity: string;
  wheel: string;
  /** `{hue}` y `{saturation}`. */
  wheelValue: string;
  noColor: string;
  /** Nombre de un color que no es de Material. */
  customColor: string;
  copy: string;
  copyHex: string;
  copied: string;
  notCopied: string;
  saveColor: string;
  saveColorHint: string;
  removeColor: string;
  removeColorHint: string;
  /** `{name}`: la paleta. */
  saved: string;
  alreadySaved: string;
  notSaved: string;
  duplicated: string;
  values: string;
  /** La paleta de serie, y el grupo de los colores guardados. */
  colors: string;
  savedColors: string;
  /** Nombres de las paletas que se crean: `{n}`, el número; `{name}`, la copiada. */
  ownPalette: string;
  numberedPalette: string;
  copyName: string;
  /** Los 19 colores de Material, en su orden. */
  hues: readonly string[];
}

export const SWATCH_LABELS: Record<string, SwatchPickerLabels> = {
  es: {
    choose: 'Elegir color',
    picker: 'Selector de color',
    grid: 'Cuadrícula',
    list: 'Lista',
    custom: 'Personalizado',
    rename: 'Nombre de la paleta',
    cancel: 'Cancelar',
    save: 'Guardar',
    delete: 'Eliminar',
    confirmDelete: '¿Eliminar «{name}»?',
    palette: 'Paleta',
    manage: 'Gestionar paletas',
    newPalette: 'Nueva paleta',
    duplicate: 'Duplicar',
    renameItem: 'Renombrar',
    listHeight: 'Alto de la lista',
    empty: 'Sin colores. Elige uno y pulsa «Guardar color».',
    red: 'Rojo',
    green: 'Verde',
    blue: 'Azul',
    brightness: 'Brillo',
    opacity: 'Opacidad',
    wheel: 'Tono y saturación',
    wheelValue: 'Tono {hue}°, saturación {saturation} %',
    noColor: 'Sin color',
    customColor: 'Personalizado',
    copy: 'Copiar código',
    copyHex: 'Copiar HEX',
    copied: 'Copiado',
    notCopied: 'No se copió',
    saveColor: 'Guardar color',
    saveColorHint: 'Guardar color en una paleta propia',
    removeColor: 'Quitar color',
    removeColorHint: 'Quitar el color de esta paleta',
    saved: 'Guardado en «{name}»',
    alreadySaved: '«{name}» ya lo tiene',
    notSaved: 'No se pudo guardar en el navegador',
    duplicated: 'Paleta duplicada',
    values: 'Valores del color',
    colors: 'Colores',
    savedColors: 'Mis colores',
    ownPalette: 'Mi paleta',
    numberedPalette: 'Paleta {n}',
    copyName: '{name} (copia{n})',
    hues: [
      'Rojo', 'Rosa', 'Púrpura', 'Púrpura oscuro', 'Índigo', 'Azul', 'Azul claro', 'Cian', 'Verde azulado', 'Verde', 'Verde claro',
      'Lima', 'Amarillo', 'Ámbar', 'Naranja', 'Naranja oscuro', 'Marrón', 'Gris', 'Gris azulado',
    ],
  },
  en: {
    choose: 'Choose color',
    picker: 'Color picker',
    grid: 'Grid',
    list: 'List',
    custom: 'Custom',
    rename: 'Palette name',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    confirmDelete: 'Delete “{name}”?',
    palette: 'Palette',
    manage: 'Manage palettes',
    newPalette: 'New palette',
    duplicate: 'Duplicate',
    renameItem: 'Rename',
    listHeight: 'List height',
    empty: 'No colors. Pick one and press “Save color”.',
    red: 'Red',
    green: 'Green',
    blue: 'Blue',
    brightness: 'Brightness',
    opacity: 'Opacity',
    wheel: 'Hue and saturation',
    wheelValue: 'Hue {hue}°, saturation {saturation}%',
    noColor: 'No color',
    customColor: 'Custom',
    copy: 'Copy code',
    copyHex: 'Copy HEX',
    copied: 'Copied',
    notCopied: 'Not copied',
    saveColor: 'Save color',
    saveColorHint: 'Save color to a palette of your own',
    removeColor: 'Remove color',
    removeColorHint: 'Remove the color from this palette',
    saved: 'Saved to “{name}”',
    alreadySaved: 'Already in “{name}”',
    notSaved: 'Could not save in the browser',
    duplicated: 'Palette duplicated',
    values: 'Color values',
    colors: 'Colors',
    savedColors: 'My colors',
    ownPalette: 'My palette',
    numberedPalette: 'Palette {n}',
    copyName: '{name} (copy{n})',
    hues: [
      'Red', 'Pink', 'Purple', 'Deep purple', 'Indigo', 'Blue', 'Light blue', 'Cyan', 'Teal', 'Green', 'Light green',
      'Lime', 'Yellow', 'Amber', 'Orange', 'Deep orange', 'Brown', 'Grey', 'Blue grey',
    ],
  },
};
