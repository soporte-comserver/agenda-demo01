import Reserva from '@/components/Reserva';
import { CONSULTORIO } from '@/lib/config';

export default function Inicio() {
  return (
    <>
      <header className="phero band">
        <div className="wrap">
          <div className="av" aria-hidden="true">{CONSULTORIO.iniciales}</div>
          <div>
            <h1>Agenda tu cita</h1>
            <p>{CONSULTORIO.fisio} · {CONSULTORIO.nombre} · {CONSULTORIO.direccion}</p>
          </div>
        </div>
      </header>
      <main className="band">
        <Reserva />
      </main>
      <footer className="pie">
        ¿Dudas? Llámanos al {CONSULTORIO.telefono}. · Sistema de citas por{' '}
        <a href="https://www.comserver.com.mx" target="_blank" rel="noopener noreferrer">COMSERVER</a>
      </footer>
    </>
  );
}
