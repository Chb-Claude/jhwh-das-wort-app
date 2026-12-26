import SwiftUI
import WidgetKit

struct Eintrag: TimelineEntry {
    let date: Date
    let vers: Tagesvers
}

struct Anbieter: TimelineProvider {
    private let liste = Tagesvers.laden(Bundle.main.url(forResource: "tagesverse", withExtension: "json"))

    private func eintrag(_ datum: Date) -> Eintrag { Eintrag(date: datum, vers: Tagesvers.fuer(datum, in: liste)) }

    func placeholder(in context: Context) -> Eintrag { eintrag(Date()) }
    func getSnapshot(in context: Context, completion: @escaping (Eintrag) -> Void) { completion(eintrag(Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Eintrag>) -> Void) {
        // Eine Woche im Voraus, Wechsel jeweils um Mitternacht
        let heute = Calendar.current.startOfDay(for: Date())
        let tage = (0..<7).compactMap { Calendar.current.date(byAdding: .day, value: $0, to: heute) }
        completion(Timeline(entries: tage.map(eintrag), policy: .atEnd))
    }
}

struct WidgetInhalt: View {
    @Environment(\.widgetFamily) private var familie
    let vers: Tagesvers

    private var groesse: Groesse {
        switch familie {
        case .systemSmall: return .klein
        case .systemMedium: return .mittel
        case .accessoryRectangular: return .sperrbildschirm
        case .accessoryInline: return .zeile
        default: return .gross
        }
    }

    var body: some View {
        let ansicht = TagesversAnsicht(vers: vers, groesse: groesse).widgetURL(URL(string: "jhwhdaswort://vers/\(vers.k)"))
        if #available(iOS 17.0, *) {
            ansicht.containerBackground(Color(uiColor: .secondarySystemGroupedBackground), for: .widget)
        } else if groesse == .sperrbildschirm || groesse == .zeile {
            ansicht
        } else {
            ansicht.padding().background(Color(uiColor: .secondarySystemGroupedBackground))
        }
    }
}

@main
struct TagesversWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Tagesvers", provider: Anbieter()) { WidgetInhalt(vers: $0.vers) }
            .configurationDisplayName("Vers des Tages")
            .description("Jeden Tag ein Vers aus der Schlachter-Bibel 1951.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline])
    }
}
