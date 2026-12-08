/** RF-51 · Traducciones de PYROS al español: nombres de los 12 programas y objetivos publicados en PSI
 * (`objetivoExtracto` del inventario). Son traducciones, no datos nuevos: el original en inglés sigue siendo la fuente. */
import type { ProgramId } from './programs.ts';

export const TRANSLATION_NOTE = 'traducción de PYROS del objetivo publicado en PSI';

export const PROGRAM_ES: Record<ProgramId, string> = {
  ACME: 'Combustión avanzada mediante experimentos en microgravedad',
  BASS: 'Combustión y supresión de sólidos',
  'BASS-II': 'Combustión y supresión de sólidos II',
  FLEX: 'Experimento de extinción de llamas',
  'FLEX-2': 'Experimento de extinción de llamas 2',
  CFI: 'Investigación de llamas frías',
  SPICE: 'Experimento del punto de humo en coflujo',
  SLICE: 'Experimento de estructura y despegue de llamas',
  SAME: 'Experimento de medición de humo y aerosoles',
  'SAME-R': 'Experimento de medición de humo y aerosoles, segundo vuelo',
  SAFFIRE: 'Experimento de seguridad contra incendios en naves (Saffire)',
  DAFT: 'Prueba de viabilidad para medir polvo y aerosoles',
};

const SAFFIRE = 'Determinar con qué rapidez crece un incendio de gran escala en baja gravedad e investigar los límites de inflamabilidad en baja gravedad frente a los del ensayo de selección de materiales de la NASA en gravedad normal.';

export const OBJECTIVE_ES: Record<string, string> = {
  'PSI-10': 'Obtener los límites de formación de hollín en llamas de difusión esféricas, normales e inversas, casi estacionarias, según el caudal, Zst, la cantidad de inerte (N₂ o CO₂) y la presión, en llamas de etileno y de metano.',
  'PSI-20': 'Establecer en qué condiciones arde un material en un ambiente de microgravedad en calma, en función de las propiedades del material.',
  'PSI-21': 'Caracterizar llamas de difusión débiles en coflujo de metano y etileno según la velocidad y la dilución del combustible, para poner a prueba modelos computacionales en los extremos de dilución.',
  'PSI-22': 'Entender la relación entre el voltaje del campo eléctrico y la corriente de quimioiones, analizar cómo responden las llamas a cambios del campo, evaluar la formación de hollín y caracterizar llamas despegadas estabilizadas cerca del límite.',
  'PSI-23': 'Hacer experimentos con llamas con y sin hollín para compararlos con simulaciones detalladas y evaluar propiedades de transporte y cinética química, incluida la quimioluminiscencia.',
  'PSI-159': 'Determinar en qué condiciones aparecen llamas frías de difusión con propano, n-butano y n-pentano, en llamas normales e inversas y en un amplio rango de Zst, temperatura adiabática y caudal.',
  'PSI-26': 'Empezar a cerrar la brecha entre el ensayo n.º 1 de la norma NASA-STD-6001 en gravedad normal, los ensayos de microgravedad en tierra y la inflamabilidad real de los materiales en microgravedad.',
  'PSI-25': 'Estudiar la ignición, el crecimiento y la propagación de la llama y los límites de extinción de combustibles sólidos con flujo forzado de baja velocidad. Sus resultados alimentan los modelos computacionales con que se diseñan sistemas de detección y supresión de incendios en microgravedad y en la Tierra.',
  'PSI-69': 'Trazar los límites de inflamabilidad de combustibles líquidos en microgravedad, medir la eficacia de supresores gaseosos como CO₂, helio y SF₆, y desarrollar modelos predictivos de los límites de combustión en gravedad reducida.',
  'PSI-68': 'Extender los resultados de FLEX-1 a combustibles y condiciones ambientales parecidas a las de un combustor real, y aportar datos experimentales de referencia sobre la combustión de gotas de dos componentes en un amplio rango de condiciones iniciales.',
  'PSI-39': 'Examinar la combustión del n-dodecano y de mezclas de n-dodecano e isododecano a presiones de 0,25 a 5 atm, y analizar el efecto de la dilución con helio en las llamas frías.',
  'PSI-107': 'Entender mejor la combustión observando llamas en microgravedad a bordo de la ISS y en experimentos análogos en tierra, incluida la identificación de las propiedades del punto de humo laminar de llamas sin flotación.',
  'PSI-106': 'Entender mejor la estructura y la estabilidad de las llamas de difusión laminares en microgravedad, incluidos los límites de velocidad de despegue para distintos combustibles y diámetros de quemador.',
  'PSI-102': 'Cuantificar el tamaño que alcanzan las partículas líquidas de humo en baja gravedad y relacionar su distribución de tamaños con las condiciones de generación y transporte del humo.',
  'PSI-101': 'Como en SAME, cuantificar el tamaño que alcanzan las partículas líquidas de humo en baja gravedad y relacionar su distribución de tamaños con las condiciones de generación y transporte del humo.',
  'PSI-98': SAFFIRE,
  'PSI-99': SAFFIRE,
  'PSI-100': SAFFIRE,
  'PSI-47': 'Mitigar el riesgo técnico de SAME, que dependía de un contador comercial de núcleos de condensación (TSI P-Trak) para cuantificar aerosoles de humo en microgravedad.',
};

/** Tipo de combustible en palabras, a partir de la clase que da la página del reto (src/data/safety.ts). */
export const FUEL_WORDS: Record<string, string> = {
  gases: 'llamas de combustibles gaseosos',
  gotas: 'gotas de combustible líquido',
  'sólidos y gases': 'combustibles sólidos y gaseosos',
  sólidos: 'materiales sólidos, como tejidos y plásticos',
};
