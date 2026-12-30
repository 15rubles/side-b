import { ArrowUpRight, Youtube } from 'lucide-react'
import { info, type Product } from '../shared/data'

const tracks: Record<string, [title: string, videoId: string]> = {
  'husky-partizan-vinyl.jpg': ['Колобок', 'Uqlgcv7aD5A'],
  '1klas-sukiny-deti-vinyl.jpg': ['Сукины дети', 'FfVB5_xfRs8'],
  'temny-princ-militantum-vinyl.jpg': ['завтра', 'Wlz68h2oAVQ'],
  'soda-luv-native-strangers-vinyl.jpg': ['Темнота', 'hfxMMncckMI'],
  'kai-angel-damage-vinyl.jpg': ['body double', 'rSn-9Xd_Hf8'],
  'saluki-wild-east-vinyl.jpg': ['ВЫЛЕЧИМ', 'v7Y2QYQXhiM'],
  'unnv-chern-vinyl.jpg': ['Под землёй', 'Uk8icm2DC7s'],
  'bushido-zho-sweet-and-tearz-vinyl.jpg': ['ТРЯСКА', 'hyBFmJ958V4'],
  'heronwater-1000-bars-vinyl.jpg': ['CASPIAN LOVE', 'VMuHNhzF_uw'],
  'slava-kpss-gorgorod-2-vinyl.jpg': ['Сон разума', '8fXRSosz3p4'],
  'dzhon-garik-prestizh-vinyl.jpg': ['Престиж', 'nF7iT-Ah6Lw'],
  'chief-keef-finally-rich-vinyl.jpg': ['Love Sosa', 'YWyHZNBz6FE'],
  'abbey-road-vinyl.jpg': ['Here Comes the Sun', 'GKdl-GCsNJ0'],
  'atom-heart-mother-vinyl.jpg': ['Fat Old Sun', 'x7ZZZxjhL3k'],
  'led-zeppelin-iv-vinyl.jpg': ['Black Dog', '2KPEHohJMuw'],
  'kind-of-blue-vinyl.jpg': ['So What', 'ylXk1LBvIqU'],
  'rumours-vinyl.jpg': ['Dreams', 'PgagPdVM7bk'],
  'bookends-vinyl.jpg': ['Mrs. Robinson', '9C1BCAgu2I8'],
  'legend-vinyl.jpg': ['Three Little Birds', 'HNBCVM4KbUM'],
  'night-opera-vinyl.jpg': ['Bohemian Rhapsody', 'fJ9rUzIMcZQ'],
  'folsom-prison-vinyl.jpg': ['Folsom Prison Blues (Live)', 'b3A4l-mmMhU'],
  'key-of-life-vinyl.jpg': ['Sir Duke', 'EnNgASBdCeo'],
  'ziggy-stardust-vinyl.jpg': ['Starman', 'aBKEt3MhNMM'],
  'sticky-fingers-vinyl.jpg': ['Angie', 'aVLBF-UKevY'],
  'billie-eilish-vinyl.jpg': ['bad guy', 'DyDfgMOUjCI'],
  'animals-vinyl.jpg': ['House of the Rising Sun', 'MJkr0DWbhTk'],
  'balloonerism-vinyl.jpg': ['Funny Papers', 'IMUNeQ3W2ew'],
  'ok-computer-vinyl.jpg': ['Karma Police', '1uYWYWPc9HU'],
  'hejira-vinyl.jpg': ['Coyote', 'LsJunrvPw_g'],
  'parquet-courts-vinyl.jpg': ['Wide Awake', 'eZXS8Jpkiac'],
  'damn-vinyl.jpg': ['HUMBLE.', 'tvTRZJ-4EyI'],
  'currents-vinyl.jpg': ['Let It Happen', 'pFptt7Cargc'],
  'king-gizzard-flight-vinyl.jpg': ['Le Risque', 'Ik-gBAlEbQY'],
  'white-album-cd.jpg': ['While My Guitar Gently Weeps', 'zOKGcEfSwnY'],
  'back-in-black-cd.jpg': ['Back in Black', 'pAgnJDJN4VA'],
  'cars-cars-cd.jpg': ['Just What I Needed', 'TB4gJ7shVD0'],
  'joshua-tree-cd.jpg': ['With or Without You', 'ujNeHIo7oTE'],
  'master-puppets-cd.jpg': ['Master of Puppets', '6xjJ2XIbGRk'],
  'ace-of-spades-cd.jpg': ['Ace of Spades', '3mbvWn1EY6g'],
  'unplugged-cd.jpg': ['About a Girl', 'AhcttcXcRYY'],
  'blood-sugar-cd.jpg': ['By the Way', 'YXdOAUKCc0k'],
  'bends-cd.jpg': ['Creep', 'XFkzRNyygfk'],
  'morning-glory-cd.jpg': ['Wonderwall', '6hzrDeceEKc'],
  'colour-shape-cd.jpg': ['Everlong', 'eBG7P-K-r1Y'],
  'license-to-ill-cd.jpg': ['No Sleep Till Brooklyn', '07Y0cy-nvAg'],
  'ten-cd.jpg': ['Even Flow', 'CxKWTzr-k6s'],
  'superunknown-cd.jpg': ['Black Hole Sun', '3mbBbFH9fAg'],
  'core-cd.jpg': ['Plush', 'V5UOC0C0x8Q'],
  'dirt-cd.jpg': ['Would?', 'Nco_kh8xJDs'],
  'sublime-cd.jpg': ['Date Rape', '2fpYO_RjLcc'],
  'enema-state-cd.jpg': ['What’s My Age Again?', 'K7l5ZeVVoCA'],
  'kind-of-blue-cd.jpg': ['So What', 'ylXk1LBvIqU'],
}

type Props = {
  product: Product
  placement: 'tile' | 'feature' | 'detail'
}

export function TrackLink({ product, placement }: Props) {
  if (![1, 2].includes(product.categoryId) || !Object.hasOwn(tracks, product.imageUrl)) return null
  const [song, videoId] = tracks[product.imageUrl]
  const label = `Listen to ${song} by ${info(product).artist} on YouTube (opens in a new tab)`
  return (
    <a
      className={`track-link track-${placement}`}
      href={`https://www.youtube.com/watch?v=${videoId}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
    >
      <Youtube aria-hidden="true" size={20} />
      {placement === 'detail' && <strong className="truncate">{song}</strong>}
      {placement !== 'tile' && (
        <span>
          YouTube <ArrowUpRight aria-hidden="true" size={16} />
        </span>
      )}
    </a>
  )
}
