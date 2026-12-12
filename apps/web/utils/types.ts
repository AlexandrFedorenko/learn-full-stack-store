export type ActionState = { message: string; ok?: boolean };
export type actionFunction = (prevState: any, formData: FormData) => Promise<ActionState>;
