// Läuft auf dem Mac-Server: vergleicht die Tagesberechnung mit der App und zeichnet das Widget als Bild
import AppKit
import SwiftUI

let liste = Tagesvers.laden(URL(fileURLWithPath: "ios/App/TagesversWidget/tagesverse.json"))
let zone = TimeZone(identifier: "Europe/Zurich")!
var kal = Calendar(identifier: .gregorian)
kal.timeZone = zone
for (j, m, t) in [(2026, 12, 26), (2027, 3, 28), (2027, 10, 31), (2028, 2, 29)] {
    for h in [0, 23] {
        let d = kal.date(from: DateComponents(year: j, month: m, day: t, hour: h, minute: 30))!
        print("\(j)-\(m)-\(t) \(h) \(Tagesvers.fuer(d, in: liste, zone: zone).k)")
    }
}

@MainActor func zeichnen() {
    let kurz = liste.min { $0.text.count < $1.text.count }!, lang = liste.max { $0.text.count < $1.text.count }!
    let mitte = liste.first { $0.k == "43-3-16" }!
    func kachel(_ v: Tagesvers, _ g: Groesse, _ b: CGFloat, _ h: CGFloat) -> some View {
        TagesversAnsicht(vers: v, groesse: g).padding(16).frame(width: b, height: h)
            .background(RoundedRectangle(cornerRadius: 22).fill(Color(nsColor: .textBackgroundColor)))
    }
    func seite(_ s: ColorScheme) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 14) { kachel(kurz, .klein, 158, 158); kachel(mitte, .klein, 158, 158); kachel(lang, .klein, 158, 158) }
            HStack(spacing: 14) { kachel(mitte, .mittel, 338, 158); kachel(lang, .mittel, 338, 158) }
            HStack(spacing: 14) { kachel(mitte, .gross, 338, 354); kachel(lang, .gross, 338, 354) }
            HStack(spacing: 14) {
                TagesversAnsicht(vers: mitte, groesse: .sperrbildschirm).frame(width: 160, height: 72)
                TagesversAnsicht(vers: lang, groesse: .sperrbildschirm).frame(width: 160, height: 72)
            }
        }.padding(16).background(Color.gray.opacity(0.35)).environment(\.colorScheme, s)
    }
    for (s, name) in [(ColorScheme.light, "WidgetHell"), (.dark, "WidgetDunkel")] {
        NSApplication.shared.appearance = NSAppearance(named: s == .dark ? .darkAqua : .aqua)
        let r = ImageRenderer(content: seite(s))
        r.scale = 2
        let rep = NSBitmapImageRep(cgImage: r.cgImage!)
        try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "bilder/\(name).png"))
    }
}
MainActor.assumeIsolated { zeichnen() }
