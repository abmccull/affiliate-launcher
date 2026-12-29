import { frostedThemePlugin } from "@whop/react/tailwind";
import colors from "tailwindcss/colors";

// Frosted replaces Tailwind's default palette. The app UI still uses
// classes such as bg-blue-600 and text-gray-900, so restore those scales.
const defaultPalettes = {
	slate: colors.slate,
	gray: colors.gray,
	zinc: colors.zinc,
	neutral: colors.neutral,
	stone: colors.stone,
	red: colors.red,
	orange: colors.orange,
	amber: colors.amber,
	yellow: colors.yellow,
	lime: colors.lime,
	green: colors.green,
	emerald: colors.emerald,
	teal: colors.teal,
	cyan: colors.cyan,
	sky: colors.sky,
	blue: colors.blue,
	indigo: colors.indigo,
	violet: colors.violet,
	purple: colors.purple,
	fuchsia: colors.fuchsia,
	pink: colors.pink,
	rose: colors.rose,
};

export default {
	theme: {
		extend: {
			colors: defaultPalettes,
		},
	},
	plugins: [frostedThemePlugin()],
};
