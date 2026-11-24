"use client";

import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  return (
    <main className="bg-white text-black min-h-screen flex items-center justify-center ">
      <div className="w-full max-w-md ">
        <div className="bg-white p-8 text-black  shadow-lg text-center
        rounded-2xl">
          <form className="flex flex-col gap-4 w-full">
            <h1 className="text-2xl font-bold mb-4 left-0 flex">Login</h1>
            <h1 className="text-sm opacity-75 flex">CORREO</h1>
            <input
              type="text"
              placeholder="Correo"
              className="border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <h1 className="text-sm opacity-75 flex">CONTRASEÑA</h1>
            <input
              type="password"
              placeholder="Contraseña"
              className="border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-red-500 text-white rounded-sm p-2 hover:bg-red-900   transition-colors duration-300"
            >
              Ingresar
            </button>
          </form>
        </div>
                    {/* <button
              type="button"
              onClick={() => router.push("/menu_modulos")}
              className="bg-red-500 text-white rounded-sm p-2 hover:bg-red-900 transition-colors duration-300 w-full"
            >
              Ingresar
            </button> */}
      </div>

    </main>
  );
}