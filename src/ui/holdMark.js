// 438: what a tip's or the guide's button says before its name to who plays by controller: B held works it (ui/gamepad.js).
import { onPad, keyLabel } from '../core/controls.js';

export const HOLD = () => (onPad() ? `<kbd class="holdb">Hold ${keyLabel('back')}</kbd> ` : '');
