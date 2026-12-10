// south-indian-chart.component.ts
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    computed,
    effect,
    input,
    viewChild,
} from '@angular/core';
import { ChartRow } from '../../main/report/report.component';

export interface GrahaPlacement {
    graha: string;
    placement: string; // e.g. "Mithuna - Combust", "Vruschika"
}

interface ParsedGraha {
    name: string;
    isLagna: boolean;
    isCombust: boolean;
}

interface RasiCell {
    key: string; // Normalized key for matching
    label: string; // Subtle corner label (optional)
    col: number; // 0..3
    row: number; // 0..3
    aliases: string[]; // Handles spelling variations
}

// Fixed clockwise South Indian chart layout
const SOUTH_INDIAN_GRID: RasiCell[] = [
    { key: 'meena', label: 'Mee', col: 0, row: 0, aliases: ['meena', 'mina', 'pisces'] },
    { key: 'mesha', label: 'Mes', col: 1, row: 0, aliases: ['mesha', 'aries'] },
    {
        key: 'vrushabha',
        label: 'Vru',
        col: 2,
        row: 0,
        aliases: ['vrushabha', 'vrishabha', 'taurus'],
    },
    { key: 'mithuna', label: 'Mit', col: 3, row: 0, aliases: ['mithuna', 'gemini'] },
    {
        key: 'karkataka',
        label: 'Kar',
        col: 3,
        row: 1,
        aliases: ['karkataka', 'karka', 'karkata', 'cancer'],
    },
    { key: 'simha', label: 'Sim', col: 3, row: 2, aliases: ['simha', 'leo'] },
    { key: 'kanya', label: 'Kan', col: 3, row: 3, aliases: ['kanya', 'virgo'] },
    { key: 'tula', label: 'Tul', col: 2, row: 3, aliases: ['tula', 'thula', 'libra'] },
    {
        key: 'vruschika',
        label: 'Vsc',
        col: 1,
        row: 3,
        aliases: ['vruschika', 'vrishchika', 'scorpio'],
    },
    {
        key: 'dhanu',
        label: 'Dha',
        col: 0,
        row: 3,
        aliases: ['dhanu', 'dhanus', 'dhanassu', 'sagittarius'],
    },
    { key: 'makara', label: 'Mak', col: 0, row: 2, aliases: ['makara', 'capricorn'] },
    { key: 'kumbha', label: 'Kum', col: 0, row: 1, aliases: ['kumbha', 'aquarius'] },
];

@Component({
    selector: 'app-south-indian-chart',
    template: `
        <div class="chart-wrapper">
            <canvas #chartCanvas class="chart-canvas"></canvas>
        </div>
    `,
    styles: `
        .chart-wrapper {
            display: flex;
            justify-content: center;
            padding: 1rem;
        }
        .chart-canvas {
            max-width: 100%;
            height: auto;
            display: block;
        }
    `,
})
export class SouthIndianChartComponent {
    // Signal inputs
    readonly placements = input.required<ChartRow[]>();
    readonly title = input<string>('Rasi Chart');
    readonly subtitle = input<string>('D1');
    readonly size = input<number>(360); // Logical CSS size in px
    readonly showRasiLabels = input<boolean>(true);

    // Signal-based viewChild query (replaces @ViewChild)
    private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('chartCanvas');

    // Group grahas by normalized Rasi key whenever `placements` changes
    private readonly grahasByRasi = computed(() => {
        const map = new Map<string, ParsedGraha[]>();

        for (const item of this.placements()) {
            const rasiRaw = item.description.split('-')[0]?.trim().toLowerCase() ?? '';
            const cell = SOUTH_INDIAN_GRID.find((c) => c.aliases.includes(rasiRaw));
            if (!cell) continue;

            const isLagna = item.graha.trim().toLowerCase() === 'lagna';
            const isCombust =
                /\bcombust\b/i.test(item.description) &&
                !/\bnot\s+combust\b/i.test(item.description);

            const list = map.get(cell.key) ?? [];
            list.push({
                name: item.graha.trim(),
                isLagna,
                isCombust,
            });
            map.set(cell.key, list);
        }

        return map;
    });

    constructor() {
        // Automatically redraws whenever the canvas mounts or any input signal changes
        effect(() => {
            const canvasEl = this.canvasRef()?.nativeElement;
            if (!canvasEl) return;

            this.drawChart(
                canvasEl,
                this.grahasByRasi(),
                this.title(),
                this.subtitle(),
                this.size(),
                this.showRasiLabels(),
            );
        });
    }

    private drawChart(
        canvas: HTMLCanvasElement,
        grahasByRasi: Map<string, ParsedGraha[]>,
        title: string,
        subtitle: string,
        size: number,
        showRasiLabels: boolean,
    ): void {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Scale for crisp rendering on high-DPI mobile/desktop screens
        const dpr = window.devicePixelRatio || 1;
        canvas.width = size * dpr;
        canvas.height = size * dpr;
        canvas.style.width = `${size}px`;
        canvas.style.height = `${size}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const pad = 4;
        const gridSize = size - pad * 2;
        const cellSize = gridSize / 4;

        // Theme colors matching your app's purple/lavender palette
        const bgColor = '#ffffff';
        const centerBg = '#f8f5fc';
        const borderColor = '#5e35b1';
        const innerLineColor = '#b39ddb';
        const textColor = '#212121';
        const lagnaColor = '#512da8';
        const combustColor = '#c62828';
        const rasiLabelColor = '#9e9e9e';

        // Clear canvas
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, size, size);

        // Fill center 2x2 area
        ctx.fillStyle = centerBg;
        ctx.fillRect(pad + cellSize, pad + cellSize, cellSize * 2, cellSize * 2);

        // Draw each of the 12 Rasi cells
        for (const cell of SOUTH_INDIAN_GRID) {
            const x = pad + cell.col * cellSize;
            const y = pad + cell.row * cellSize;
            const grahas = grahasByRasi.get(cell.key) ?? [];
            const hasLagna = grahas.some((g) => g.isLagna);

            // Cell border
            ctx.strokeStyle = innerLineColor;
            ctx.lineWidth = 1.25;
            ctx.strokeRect(x, y, cellSize, cellSize);

            // Traditional double diagonal lines in the top-left corner for Lagna
            if (hasLagna) {
                ctx.strokeStyle = lagnaColor;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(x, y + 14);
                ctx.lineTo(x + 14, y);
                ctx.moveTo(x, y + 20);
                ctx.lineTo(x + 20, y);
                ctx.stroke();
            }

            if (showRasiLabels) {
                ctx.fillStyle = rasiLabelColor;
                ctx.font = '10px "Lexend", sans-serif';
                ctx.textAlign = 'right';
                ctx.textBaseline = 'bottom';
                ctx.fillText(cell.label, x + cellSize - 4, y + cellSize - 3);
            }

            // Render Grahas inside the cell
            if (grahas.length > 0) {
                const fontSize = grahas.length >= 4 ? 11 : 12.5;
                const lineHeight = fontSize + 4;
                const totalHeight = grahas.length * lineHeight;
                let currentY = y + (cellSize - totalHeight) / 2 + lineHeight / 2;

                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                for (const g of grahas) {
                    ctx.font = g.isLagna
                        ? `600 ${fontSize}px "Lexend", sans-serif`
                        : `500 ${fontSize}px "Lexend", sans-serif`;

                    ctx.fillStyle = g.isLagna ? lagnaColor : g.isCombust ? combustColor : textColor;

                    const displayText = g.isCombust ? `${g.name}*` : g.name;
                    ctx.fillText(displayText, x + cellSize / 2, currentY);
                    currentY += lineHeight;
                }
            }
        }

        // Outer frame border
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, pad, gridSize, gridSize);

        // Inner border around the center 2x2 box
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pad + cellSize, pad + cellSize, cellSize * 2, cellSize * 2);

        // Center title & subtitle
        const centerX = size / 2;
        const centerY = size / 2;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = lagnaColor;
        ctx.font = '600 16px "Lexend", serif';
        ctx.fillText(title, centerX, subtitle ? centerY - 10 : centerY);

        if (subtitle) {
            ctx.fillStyle = '#616161';
            ctx.font = '500 13px "Lexend", sans-serif';
            ctx.fillText(subtitle, centerX, centerY + 12);
        }

        // Small legend at bottom of center box if any planet is combust
        const hasAnyCombust = Array.from(grahasByRasi.values()).some((list) =>
            list.some((g) => g.isCombust),
        );
        if (hasAnyCombust) {
            ctx.fillStyle = combustColor;
            ctx.font = '10px "Lexend", sans-serif';
            ctx.fillText('* Combust', centerX, pad + cellSize * 3 - 12);
        }
    }
}
