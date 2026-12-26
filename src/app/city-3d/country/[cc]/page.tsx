import { redirect } from 'next/navigation';

/** Country-level 3D islands are retired; redirect legacy links cleanly to the 3D city atlas. */
export default function Country3DPage() {
  redirect('/city-3d');
}
