package org.sharegrid.demo;

import java.util.List;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Profile("demo")
@RestController
class DemoCatalog {
    record Need(String id, String category, String title, String groupName,
                String area, String quantity, String details) {}

    @GetMapping("/api/v1/demo/needs")
    List<Need> needs() {
        return List.of(
            new Need("rice", "Food", "Rice & lentils", "Open Table Kitchen",
                "Indiranagar", "25 kg", "Sealed bags of rice or dal for weekday community lunches. Smaller packs help us split supplies between kitchens."),
            new Need("books", "Education", "School notebooks", "Little Steps Library",
                "Koramangala", "60 books", "New ruled notebooks for our after-school reading and writing group. A5 or larger, with at least 80 pages."),
            new Need("clothes", "Clothing", "Warm clothing", "Neighbourhood Shelter",
                "Jayanagar", "30 pieces", "Clean adult sweaters and jackets in good condition. Please label each bundle by size.")
        );
    }
}