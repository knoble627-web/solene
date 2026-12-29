import { BagProvider } from "../components/bag";
import { Footer } from "../components/footer";
import { Ring } from "../components/ring";
import { Runway } from "../components/runway";
import { Lookbook } from "../components/sable/lookbook";

export default function Page() {
  return (
    <BagProvider>
      <main>
        <div id="home"><Lookbook /></div>
        <div id="runway"><Runway /></div>
        <div id="edit"><Ring /></div>
      </main>
      <Footer />
    </BagProvider>
  );
}
