// Small coloured console logger, so deployment output stays readable in a terminal.
import { styleText } from "node:util";

const format = (args: unknown[]) => args.map(String).join(" ");

export const logger = {
	info: (...args: unknown[]) => console.log(styleText("cyan", format(args))),
	success: (...args: unknown[]) => console.log(styleText("green", format(args))),
	warn: (...args: unknown[]) => console.log(styleText("white", format(args))),
	error: (...args: unknown[]) => console.log(styleText("red", format(args)))
}
