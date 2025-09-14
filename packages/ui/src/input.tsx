interface InputProps{
    type:string;
    placeholder:string;
    classname?:string;
    variant:"primary" | "outline";
}
const inputStyles={
    primary:"bg-gray-100 text-gray-700 px-4 py-2 rounded-lg border border-gray-300",
    outline:"border border-gray-300 text-gray-700 px-4 py-2 rounded-lg"
}
export const Input=({type,placeholder,classname,variant}:InputProps)=>{
    return<input type={type} placeholder={placeholder} className={`${inputStyles[variant]} ${classname}`} />
}