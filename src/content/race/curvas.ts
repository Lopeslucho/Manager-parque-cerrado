/** Nombre de una curva con su artículo: «Copse», «la curva 11», «la S de Senna». Los nombres de personas y de marcas se dicen por número. */
const POR_NUMERO = /^(Michael|Nelson|Lewis|Nigel|Jean|Ayrton|Niki|Jochen|Hans|Arie|Rob|Louis|Mois|Adri|Red Bull|Elf|Repsol|Renault|Seat|Würth|Banc|Europcar|New Holland|Norte$|Masters|Primera|Segunda|Brabham|Jones|Whiteford|Ascari|Stewart|Senna$|Prost|Rauch|Gerlach|Memorial)/;
export const nombreCurva = (n: number, name?: string): string => {
  if (!name || POR_NUMERO.test(name)) return `la curva ${n}`;
  if (/Parabolica/.test(name)) return 'la Parabólica'; if (name === 'Túnel') return 'el túnel'; if (/^Muro/.test(name)) return `el ${name}`;
  if (/^(Horquilla|Chicana)/.test(name)) return `la ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
  return /^(S |Nueva|Variante|Curva|Subida|Descida|Junção|Ferradura)/.test(name) ? `la ${name}` : name;
};
