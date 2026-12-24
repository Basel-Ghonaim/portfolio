// The owner's own words, from the CV.
const SERVICES = [
  {
    name: 'تحرير الفيديو',
    covers:
      'مونتاج ريلز وإعلانات وتغطية فعاليات، قص على الإيقاع، نصوص متزامنة مع الصوت، تفريغ خلفيات، تصحيح ألوان، مؤثرات ومكساج',
  },
  {
    name: 'موشن جرافيك',
    covers: 'إعلانات متحركة، مشاهد ثلاثية الأبعاد، مقدمات وخواتم، قوالب لسلاسل الفيديو',
  },
  {
    name: 'فيديو بالذكاء الاصطناعي',
    covers: 'إعلانات كاملة بدون تصوير، شخصيات ثابتة بين المشاهد، تعليق صوتي',
  },
  {
    name: 'كتابة المحتوى والإخراج',
    covers: 'فكرة الإعلان، السيناريو، خطة المحتوى الشهرية، الستوري بورد',
  },
  {
    name: 'السوشيال ميديا والهوية البصرية',
    covers: 'بوستات، أغلفة ريلز وهايلايت، هوية بصرية متكاملة',
  },
];

/** What the owner offers, set as text: the name large, and what it covers beside or under it. */
export function Services() {
  return (
    <section aria-labelledby="services-title" className="pt-16 md:pt-24">
      <h2 id="services-title" className="text-heading-1">
        شو بقدّم
      </h2>
      <dl className="mt-4 md:mt-6">
        {SERVICES.map((service) => (
          <div key={service.name} className="border-t py-5 md:grid md:grid-cols-3 md:gap-8 md:py-7">
            <dt className="text-heading-2">{service.name}</dt>
            <dd className="mt-1 max-w-prose text-body text-pretty text-muted-foreground md:col-span-2 md:mt-0">
              {service.covers}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
