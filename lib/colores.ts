/** un color por área, el mismo en la escena, en la tabla y en las barras */
export const TONOS = ["#0f6e6b", "#4f7fa6", "#d6a44a", "#7d5a86", "#8a9f57", "#3aa59b", "#d96b47", "#5c6f8f"];
export const tono = (i: number) => TONOS[i % TONOS.length];
